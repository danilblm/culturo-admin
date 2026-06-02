import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, BookOpen, Upload, Zap } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { PageLoader } from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import Input from '@/components/ui/Input'
import { categoryService } from '@/services/categoryService'
import { adminService } from '@/services/adminService'
import { logActivity } from '@/store/activityStore'
import { getCategoryGradient, capitalizeWords } from '@/utils/format'
import type { Category } from '@/types'

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
})
type CategoryFormData = z.infer<typeof schema>

export default function CategoriesPage() {
  const queryClient = useQueryClient()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Category | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [iconFile, setIconFile] = useState<File | null>(null)
  const [iconPreview, setIconPreview] = useState<string | null>(null)

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.getAll,
  })

  // Quiz counts per category come from /admin/stats (shared cache with the dashboard).
  const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminService.getGlobalStats,
    retry: false,
  })

  // Map: lowercased category name -> number of quizzes (case-insensitive join).
  const quizCountByName = new Map(
    (stats?.content?.topCategories ?? []).map((c) => [c.name.toLowerCase(), c.quizzes]),
  )

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: ({ fd }: { fd: globalThis.FormData; name: string }) => categoryService.create(fd),
    onSuccess: (_res, { name }) => {
      toast.success('Catégorie créée')
      logActivity({ type: 'category', action: 'create', title: 'Catégorie créée', desc: name, path: '/categories' })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      closeForm()
    },
    onError: () => toast.error('Échec de la création de la catégorie'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, fd }: { id: string; fd: globalThis.FormData; name: string }) => categoryService.update(id, fd),
    onSuccess: (_res, { name }) => {
      toast.success('Catégorie mise à jour')
      logActivity({ type: 'category', action: 'update', title: 'Catégorie modifiée', desc: name, path: '/categories' })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      closeForm()
    },
    onError: () => toast.error('Échec de la mise à jour de la catégorie'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoryService.delete(id),
    onSuccess: () => {
      toast.success('Catégorie supprimée')
      logActivity({ type: 'category', action: 'delete', title: 'Catégorie supprimée', desc: deleteTarget?.name ?? 'Catégorie', path: '/categories' })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setDeleteTarget(null)
    },
    onError: () => toast.error('Échec de la suppression de la catégorie'),
  })

  const openCreate = () => {
    setEditTarget(null)
    reset({ name: '' })
    setIconFile(null)
    setIconPreview(null)
    setIsFormOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditTarget(cat)
    reset({ name: cat.name })
    setIconFile(null)
    setIconPreview(cat.icon || null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditTarget(null)
    setIconFile(null)
    setIconPreview(null)
    reset()
  }

  const onSubmit = (data: CategoryFormData) => {
    const fd = new globalThis.FormData()
    fd.append('name', data.name)
    if (iconFile) fd.append('icon', iconFile)

    if (editTarget) {
      updateMutation.mutate({ id: editTarget.id, fd, name: data.name })
    } else {
      createMutation.mutate({ fd, name: data.name })
    }
  }

  const handleIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setIconFile(file)
      setIconPreview(URL.createObjectURL(file))
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <>
      <div className="flex justify-end mb-5">
        <Button onClick={openCreate}>
          <Plus size={16} /> Nouvelle catégorie
        </Button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : !categories?.length ? (
        <Card>
          <EmptyState
            icon={<BookOpen size={28} />}
            title="Aucune catégorie"
            description="Créez votre première catégorie pour démarrer."
            action={<Button onClick={openCreate}><Plus size={16} /> Créer une catégorie</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {categories.map((cat, idx) => {
            const count = quizCountByName.get(cat.name.toLowerCase())
            return (
              <div
                key={cat.id}
                className="group relative bg-cream-100 border border-cream-300 rounded-2xl overflow-hidden shadow-brand hover:shadow-brand-md hover:-translate-y-0.5 transition-all duration-200"
              >
                {/* Slim colored accent — keeps each category's brand identity
                    without the icon getting washed out over a full banner. */}
                <div className={`h-2 bg-gradient-to-r ${getCategoryGradient(idx + 1)}`} />

                {/* Hover actions, top-right */}
                <div className="absolute top-3.5 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label="Modifier"
                    className="w-8 h-8 rounded-lg bg-cream-50 border border-cream-300 flex items-center justify-center text-ink-700 hover:text-forest-700 hover:border-forest-300 transition-colors shadow-sm"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    aria-label="Supprimer"
                    className="w-8 h-8 rounded-lg bg-cream-50 border border-cream-300 flex items-center justify-center text-red-600 hover:text-red-700 hover:border-red-300 transition-colors shadow-sm"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center px-4 pt-6 pb-5">
                  {/* Logo on a SOLID white tile for maximum contrast & visibility */}
                  <div className="w-40 h-40 rounded-2xl bg-white border border-cream-300 shadow-sm flex items-center justify-center mb-4 p-2">
                    {cat.icon ? (
                      <>
                        <img
                          src={cat.icon}
                          alt=""
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            const img = e.currentTarget
                            img.style.display = 'none'
                            img.nextElementSibling?.classList.remove('hidden')
                          }}
                        />
                        <BookOpen size={56} className="text-forest-600 hidden" />
                      </>
                    ) : (
                      <BookOpen size={56} className="text-forest-600" />
                    )}
                  </div>

                  {/* Name */}
                  <p className="font-serif text-lg font-semibold text-ink-900 truncate w-full" title={capitalizeWords(cat.name)}>
                    {capitalizeWords(cat.name)}
                  </p>

                  {/* Quiz count pill */}
                  <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-gold-300/20 text-xs font-medium text-gold-600">
                    <Zap size={12} className="shrink-0" />
                    <span>{count != null ? `${count} quiz` : 'Catégorie de quiz'}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Form modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={closeForm}
        title={editTarget ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        size="sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Nom de la catégorie"
            placeholder="ex. Histoire, Sciences..."
            error={errors.name?.message}
            {...register('name')}
          />

          {/* Icon upload */}
          <div>
            <p className="text-sm font-medium text-ink-700 mb-2">Icône (optionnel)</p>
            <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-cream-400 bg-cream-50 rounded-lg cursor-pointer hover:border-forest-400 hover:bg-cream-100 transition-colors">
              {iconPreview ? (
                <img src={iconPreview} alt="aperçu" className="h-16 w-16 object-contain" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-ink-400">
                  <Upload size={24} />
                  <p className="text-xs">Cliquez pour ajouter une icône</p>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleIconChange} />
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={closeForm}>Annuler</Button>
            <Button type="submit" className="flex-1" loading={isPending}>
              {editTarget ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Supprimer la catégorie"
        description={`Supprimer « ${deleteTarget ? capitalizeWords(deleteTarget.name) : ''} » ? Les quiz associés peuvent être affectés.`}
        loading={deleteMutation.isPending}
      />
    </>
  )
}
