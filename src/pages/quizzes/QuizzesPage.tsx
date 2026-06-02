import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Zap, ChevronLeft, ChevronRight, X, AlertCircle, Download, Eye, Upload, CheckCircle2 } from 'lucide-react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Tooltip from '@/components/ui/Tooltip'
import { TableSkeleton } from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { quizService } from '@/services/quizService'
import { categoryService } from '@/services/categoryService'
import { countryService } from '@/services/countryService'
import { logActivity } from '@/store/activityStore'
import { truncate } from '@/utils/format'
import { exportToCSV, parseCSV } from '@/utils/csv'
import type { Quiz, Difficulty } from '@/types'

const schema = z.object({
  question: z.string().min(5, 'Au moins 5 caractères'),
  answer: z.string().min(1, 'Réponse correcte requise'),
  suggestedAnswers: z.array(z.object({ value: z.string().min(1, 'Réponse requise') })).min(2, 'Au moins 2 propositions'),
  categoryId: z.string().min(1, 'Catégorie requise'),
  countryId: z.string().optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
})

type QuizFormData = z.infer<typeof schema>

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string }[] = [
  { value: 'Easy', label: 'Facile' },
  { value: 'Medium', label: 'Moyen' },
  { value: 'Hard', label: 'Difficile' },
]

function difficultyBadgeClass(d?: Difficulty): string {
  switch (d) {
    case 'Easy': return 'bg-forest-100 text-forest-700 border-forest-200'
    case 'Medium': return 'bg-gold-300/30 text-gold-600 border-gold-300/60'
    case 'Hard': return 'bg-red-100 text-red-700 border-red-200'
    default: return 'bg-cream-200 text-ink-500 border-cream-400'
  }
}

function difficultyLabel(d?: Difficulty): string {
  return DIFFICULTY_OPTIONS.find(o => o.value === d)?.label ?? '—'
}

const LIMIT = 10

// Helper: normalize suggestedAnswer (JSON) into array of strings.
// Backend stores it as JSON (object). We accept several shapes for robustness.
function suggestedToArray(s: Quiz['suggestedAnswer'] | unknown): string[] {
  if (!s) return []
  if (Array.isArray(s)) return s.map(String)
  if (typeof s === 'object') {
    const obj = s as Record<string, unknown>
    if (Array.isArray(obj.options)) return obj.options.map(String)
    return Object.values(obj).map(String)
  }
  return []
}

export default function QuizzesPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterCountry, setFilterCountry] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState<'' | Difficulty>('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Quiz | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Quiz | null>(null)
  const [previewTarget, setPreviewTarget] = useState<Quiz | null>(null)
  const [importProgress, setImportProgress] = useState<{ total: number; done: number; failed: number } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Backend doesn't paginate /quiz — we fetch all matching the filter, paginate client-side.
  const { data: allQuizzes, isLoading, error } = useQuery({
    queryKey: ['quizzes', filterCategory, filterCountry, filterDifficulty],
    queryFn: () => quizService.getAll({
      categoryId: filterCategory || undefined,
      countryId: filterCountry || undefined,
      difficulty: filterDifficulty || undefined,
    }),
    retry: false,
  })

  const total = allQuizzes?.length ?? 0
  const totalPages = Math.max(1, Math.ceil(total / LIMIT))
  const pageItems = (allQuizzes ?? []).slice((page - 1) * LIMIT, page * LIMIT)

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoryService.getAll, retry: false })
  const { data: countries } = useQuery({ queryKey: ['countries'], queryFn: countryService.getAllCountries, retry: false })

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<QuizFormData>({
    resolver: zodResolver(schema),
    defaultValues: { suggestedAnswers: [{ value: '' }, { value: '' }, { value: '' }] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'suggestedAnswers' })

  const createMutation = useMutation({
    mutationFn: (d: QuizFormData) => quizService.create({
      question: d.question,
      answer: d.answer,
      // Backend DTO expects `suggestedAnswer` as a JSON object (IsObject)
      suggestedAnswer: { options: d.suggestedAnswers.map(s => s.value) },
      categoryId: d.categoryId,
      countryId: d.countryId || undefined,
      difficulty: d.difficulty,
    }),
    onSuccess: (_res, d) => {
      toast.success('Quiz créé')
      logActivity({ type: 'quiz', action: 'create', title: 'Quiz créé', desc: truncate(d.question, 60), path: '/quizzes' })
      queryClient.invalidateQueries({ queryKey: ['quizzes'] })
      closeForm()
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Échec de la création'
      toast.error(msg)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: string; d: QuizFormData }) =>
      quizService.update(id, {
        question: d.question,
        answer: d.answer,
        suggestedAnswer: { options: d.suggestedAnswers.map(s => s.value) },
        categoryId: d.categoryId,
        countryId: d.countryId || undefined,
        difficulty: d.difficulty,
      }),
    onSuccess: (_res, { d }) => {
      toast.success('Quiz mis à jour')
      logActivity({ type: 'quiz', action: 'update', title: 'Quiz modifié', desc: truncate(d.question, 60), path: '/quizzes' })
      queryClient.invalidateQueries({ queryKey: ['quizzes'] })
      closeForm()
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Échec de la mise à jour'
      toast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => quizService.delete(id),
    onSuccess: () => {
      toast.success('Quiz supprimé')
      logActivity({ type: 'quiz', action: 'delete', title: 'Quiz supprimé', desc: truncate(deleteTarget?.question ?? 'Quiz', 60), path: '/quizzes' })
      queryClient.invalidateQueries({ queryKey: ['quizzes'] })
      setDeleteTarget(null)
    },
    onError: () => toast.error('Échec de la suppression'),
  })

  // ---- CSV Export ----
  const handleExportCSV = () => {
    if (!allQuizzes?.length) { toast('Aucun quiz à exporter'); return }
    exportToCSV(
      `culturo-quizzes-${new Date().toISOString().slice(0, 10)}`,
      allQuizzes.map(q => ({
        id: q.id,
        question: q.question,
        answer: q.answer,
        difficulty: q.difficulty ?? '',
        category: q.category?.name ?? '',
        country: q.country?.name ?? '',
        options: suggestedToArray(q.suggestedAnswer).join(' | '),
      })),
      [
        { key: 'id', label: 'ID' },
        { key: 'question', label: 'Question' },
        { key: 'answer', label: 'Réponse' },
        { key: 'difficulty', label: 'Difficulté' },
        { key: 'category', label: 'Catégorie' },
        { key: 'country', label: 'Pays' },
        { key: 'options', label: 'Propositions' },
      ],
    )
    toast.success('Export CSV téléchargé')
  }

  // ---- CSV Import ----
  // Expected columns: question, answer, options (pipe-separated), categoryName, countryName?, difficulty?
  const handleImportClick = () => fileInputRef.current?.click()

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // reset for re-import
    if (!file) return
    if (!categories?.length) { toast.error('Catégories pas encore chargées, réessayez'); return }

    const text = await file.text()
    const rows = parseCSV(text)
    if (!rows.length) { toast.error('Fichier CSV vide ou invalide'); return }

    const catByName = new Map((categories ?? []).map(c => [c.name.toLowerCase(), c.id]))
    const countryByName = new Map((countries ?? []).map(c => [c.name.toLowerCase(), c.id]))

    setImportProgress({ total: rows.length, done: 0, failed: 0 })
    let done = 0
    let failed = 0

    for (const row of rows) {
      const question = row.question?.trim()
      const answer = row.answer?.trim()
      const optionsRaw = row.options ?? row.suggestedAnswers ?? ''
      const categoryName = (row.category ?? row.categoryName ?? '').trim().toLowerCase()
      const countryName = (row.country ?? row.countryName ?? '').trim().toLowerCase()
      const difficulty = (row.difficulty ?? 'Easy').trim() as Difficulty

      const categoryId = catByName.get(categoryName)
      const countryId = countryName ? countryByName.get(countryName) : undefined
      const options = optionsRaw.split('|').map(s => s.trim()).filter(Boolean)

      if (!question || !answer || !categoryId || options.length < 2) {
        failed++
        setImportProgress({ total: rows.length, done, failed })
        continue
      }

      try {
        await quizService.create({
          question, answer,
          suggestedAnswer: { options },
          categoryId,
          countryId,
          difficulty: ['Easy', 'Medium', 'Hard'].includes(difficulty) ? difficulty : 'Easy',
        })
        done++
      } catch {
        failed++
      }
      setImportProgress({ total: rows.length, done, failed })
    }

    queryClient.invalidateQueries({ queryKey: ['quizzes'] })
    toast.success(`Import terminé : ${done} créés, ${failed} échoués`)
    if (done > 0) {
      logActivity({
        type: 'import',
        action: 'create',
        title: 'Import de quiz',
        desc: `${done} quiz importé${done > 1 ? 's' : ''}${failed ? ` · ${failed} échoué${failed > 1 ? 's' : ''}` : ''}`,
        path: '/quizzes',
      })
    }
    setTimeout(() => setImportProgress(null), 3000)
  }

  const openCreate = () => {
    setEditTarget(null)
    reset({ suggestedAnswers: [{ value: '' }, { value: '' }, { value: '' }], question: '', answer: '', categoryId: '', countryId: '', difficulty: 'Easy' })
    setIsFormOpen(true)
  }

  const openEdit = (quiz: Quiz) => {
    setEditTarget(quiz)
    const sugg = suggestedToArray(quiz.suggestedAnswer)
    reset({
      question: quiz.question,
      answer: quiz.answer,
      suggestedAnswers: sugg.length >= 2 ? sugg.map(v => ({ value: v })) : [{ value: '' }, { value: '' }],
      categoryId: quiz.categoryId ?? quiz.category?.id ?? '',
      countryId: quiz.countryId ?? quiz.country?.id ?? '',
      difficulty: quiz.difficulty ?? 'Easy',
    })
    setIsFormOpen(true)
  }

  const closeForm = () => { setIsFormOpen(false); setEditTarget(null) }

  const onSubmit = (data: QuizFormData) => {
    if (editTarget) updateMutation.mutate({ id: editTarget.id, d: data })
    else createMutation.mutate(data)
  }

  const categoryOptions = (categories ?? []).map(c => ({ value: c.id, label: c.name }))
  const countryOptions = [{ value: '', label: 'Aucun pays' }, ...(countries ?? []).map(c => ({ value: c.id, label: c.name }))]
  const isPending = createMutation.isPending || updateMutation.isPending

  // Detect 403 (admin-only endpoint)
  const errorStatus = (error as { response?: { status?: number } })?.response?.status
  const isForbidden = errorStatus === 403

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={filterCategory}
            onChange={e => { setFilterCategory(e.target.value); setPage(1) }}
            className="bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 appearance-none cursor-pointer"
          >
            <option value="">Toutes catégories</option>
            {categoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select
            value={filterCountry}
            onChange={e => { setFilterCountry(e.target.value); setPage(1) }}
            className="bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 appearance-none cursor-pointer"
          >
            <option value="">Tous pays</option>
            {(countries ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select
            value={filterDifficulty}
            onChange={e => { setFilterDifficulty(e.target.value as '' | Difficulty); setPage(1) }}
            className="bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 appearance-none cursor-pointer"
          >
            <option value="">Toutes difficultés</option>
            {DIFFICULTY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip content="Importer depuis un fichier CSV">
            <Button variant="secondary" size="sm" onClick={handleImportClick}>
              <Upload size={14} /> Importer
            </Button>
          </Tooltip>
          <Tooltip content="Télécharger la liste au format CSV">
            <Button variant="secondary" size="sm" onClick={handleExportCSV}>
              <Download size={14} /> Exporter
            </Button>
          </Tooltip>
          <Button onClick={openCreate}><Plus size={16} /> Nouveau quiz</Button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Import progress */}
      {importProgress && (
        <Card className="mb-4 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-forest-100 flex items-center justify-center shrink-0">
            <Upload size={16} className="text-forest-700 animate-pulse" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-ink-900">Import en cours…</p>
            <p className="text-xs text-ink-500">{importProgress.done} / {importProgress.total} créés · {importProgress.failed} échoués</p>
            <div className="mt-2 h-1.5 rounded-full bg-cream-300 overflow-hidden">
              <div
                className="h-full bg-forest-600 transition-all duration-200"
                style={{ width: `${((importProgress.done + importProgress.failed) / importProgress.total) * 100}%` }}
              />
            </div>
          </div>
        </Card>
      )}

      <Card>
        {isLoading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : isForbidden ? (
          <div className="px-6 py-16 text-center">
            <div className="w-12 h-12 mx-auto bg-gold-300/30 rounded-full flex items-center justify-center mb-3">
              <AlertCircle size={24} className="text-gold-600" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-ink-900 mb-1">Accès admin requis</h3>
            <p className="text-sm text-ink-500 max-w-md mx-auto">
              L'endpoint <code className="bg-cream-200 text-forest-700 px-1.5 py-0.5 rounded font-mono text-xs">/quiz</code> nécessite un compte administrateur.
            </p>
          </div>
        ) : !total ? (
          <EmptyState icon={<Zap size={28} />} title="Aucun quiz" description="Créez votre premier quiz ou importez-en depuis un fichier CSV." action={<Button onClick={openCreate}><Plus size={16} />Créer un quiz</Button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cream-300 bg-cream-200/40">
                    <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider">Question</th>
                    <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider hidden md:table-cell">Réponse</th>
                    <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider hidden lg:table-cell">Difficulté</th>
                    <th className="text-left px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider hidden sm:table-cell">Options</th>
                    <th className="text-right px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-300">
                  {pageItems.map((quiz) => (
                    <tr key={quiz.id} className="hover:bg-cream-200/40 transition-colors">
                      <td className="px-6 py-3.5">
                        <p className="text-ink-900 font-medium">{truncate(quiz.question, 60)}</p>
                        <p className="text-xs text-ink-500 mt-0.5">
                          {quiz.category?.name ?? '—'}
                          {' · '}
                          {quiz.country?.name ?? '—'}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 hidden md:table-cell text-ink-700 text-xs font-medium">{quiz.answer}</td>
                      <td className="px-6 py-3.5 hidden lg:table-cell">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${difficultyBadgeClass(quiz.difficulty)}`}>
                          {difficultyLabel(quiz.difficulty)}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 hidden sm:table-cell text-ink-500 text-xs">{suggestedToArray(quiz.suggestedAnswer).length} options</td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip content="Aperçu joueur">
                            <Button size="sm" variant="ghost" onClick={() => setPreviewTarget(quiz)}>
                              <Eye size={14} className="text-forest-600" />
                            </Button>
                          </Tooltip>
                          <Tooltip content="Modifier">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(quiz)}>
                              <Pencil size={14} />
                            </Button>
                          </Tooltip>
                          <Tooltip content="Supprimer">
                            <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(quiz)}>
                              <Trash2 size={14} className="text-red-600" />
                            </Button>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-cream-300">
                <p className="text-xs text-ink-500">Page {page} sur {totalPages} · {total} quiz</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setPage(p => p - 1)} disabled={page === 1}><ChevronLeft size={14} /></Button>
                  <Button size="sm" variant="secondary" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}><ChevronRight size={14} /></Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Form modal */}
      <Modal isOpen={isFormOpen} onClose={closeForm} title={editTarget ? 'Modifier le quiz' : 'Nouveau quiz'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div>
            <label className="text-sm font-medium text-ink-700 block mb-1.5">Question</label>
            <textarea
              {...register('question')}
              rows={3}
              placeholder="Saisissez votre question…"
              className="w-full bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-2 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 resize-none transition-all"
            />
            {errors.question && <p className="text-xs text-red-600 mt-1">{errors.question.message}</p>}
          </div>

          <Input label="Réponse correcte" placeholder="La bonne réponse" error={errors.answer?.message} {...register('answer')} />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-ink-700">Propositions de réponse (choix multiple)</label>
              <Button type="button" size="sm" variant="ghost" onClick={() => append({ value: '' })}>
                <Plus size={13} /> Ajouter
              </Button>
            </div>
            <div className="space-y-2">
              {fields.map((field, i) => (
                <div key={field.id} className="flex gap-2">
                  <input
                    {...register(`suggestedAnswers.${i}.value`)}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-2 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 transition-all"
                  />
                  {fields.length > 2 && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => remove(i)}>
                      <X size={14} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Catégorie *" options={categoryOptions} placeholder="Choisir une catégorie" error={errors.categoryId?.message} {...register('categoryId')} />
            <Select label="Pays (optionnel)" options={countryOptions} error={errors.countryId?.message} {...register('countryId')} />
          </div>
          <Select
            label="Difficulté"
            options={DIFFICULTY_OPTIONS}
            error={errors.difficulty?.message}
            {...register('difficulty')}
          />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={closeForm}>Annuler</Button>
            <Button type="submit" className="flex-1" loading={isPending}>{editTarget ? 'Mettre à jour' : 'Créer'}</Button>
          </div>
        </form>
      </Modal>

      {/* Player preview modal */}
      <Modal
        isOpen={!!previewTarget}
        onClose={() => setPreviewTarget(null)}
        title="Aperçu — vue joueur"
        size="md"
      >
        {previewTarget && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md border ${difficultyBadgeClass(previewTarget.difficulty)}`}>
                {difficultyLabel(previewTarget.difficulty)}
              </span>
              <span className="text-ink-500">{previewTarget.category?.name ?? '—'}</span>
              {previewTarget.country?.name && (
                <>
                  <span className="text-ink-400">·</span>
                  <span className="text-ink-500">{previewTarget.country.name}</span>
                </>
              )}
            </div>
            <div className="bg-cream-200/50 border border-cream-300 rounded-xl p-5">
              <p className="font-serif text-lg font-semibold text-ink-900">{previewTarget.question}</p>
            </div>
            <div className="space-y-2">
              {suggestedToArray(previewTarget.suggestedAnswer).map((opt, i) => {
                const isCorrect = opt.trim().toLowerCase() === previewTarget.answer.trim().toLowerCase()
                return (
                  <div
                    key={i}
                    className={`flex items-center justify-between gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
                      isCorrect
                        ? 'bg-forest-100 border-forest-300 text-forest-700'
                        : 'bg-cream-50 border-cream-300 text-ink-900 hover:border-forest-300'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                        isCorrect ? 'bg-forest-600 text-cream-50' : 'bg-cream-300 text-ink-700'
                      }`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="font-medium">{opt}</span>
                    </span>
                    {isCorrect && <CheckCircle2 size={16} className="text-forest-600" />}
                  </div>
                )
              })}
            </div>
            <div className="bg-forest-900 rounded-lg p-3 text-xs text-cream-200 font-mono">
              <p>Réponse correcte : <span className="text-gold-300">{previewTarget.answer}</span></p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Supprimer le quiz"
        description="Supprimer cette question de quiz ? Cette action est irréversible."
        loading={deleteMutation.isPending}
      />
    </>
  )
}
