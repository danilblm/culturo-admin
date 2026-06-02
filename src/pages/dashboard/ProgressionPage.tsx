import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Trophy, Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Input from '@/components/ui/Input'
import { PageLoader } from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { progressionService } from '@/services/progressionService'
import { logActivity } from '@/store/activityStore'
import type { Rank } from '@/types'

const rankSchema = z.object({
  name: z.string().min(1, 'Nom requis').max(50),
  minScore: z.number({ message: 'Doit être un nombre' }).int().min(0, 'Score minimum requis'),
  maxScore: z.number({ message: 'Doit être un nombre' }).int().min(0, 'Score maximum requis'),
}).refine((data) => data.maxScore > data.minScore, {
  message: 'Le score max doit être supérieur au score min',
  path: ['maxScore'],
})
type RankForm = z.infer<typeof rankSchema>

function getTierGradient(name?: string): string {
  const n = (name ?? '').toLowerCase()
  if (n.includes('diamond')) return 'from-sky-400 to-sky-600'
  if (n.includes('platinum')) return 'from-slate-300 to-slate-500'
  if (n.includes('gold')) return 'from-amber-300 to-amber-600'
  if (n.includes('silver')) return 'from-zinc-300 to-zinc-500'
  if (n.includes('bronze')) return 'from-orange-400 to-orange-700'
  return 'from-forest-400 to-forest-700'
}

export default function ProgressionPage() {
  const queryClient = useQueryClient()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Rank | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Rank | null>(null)

  const { data: ranks, isLoading } = useQuery({
    queryKey: ['ranks'],
    queryFn: () => progressionService.getRanks().catch(() => []),
    retry: false,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RankForm>({
    resolver: zodResolver(rankSchema),
  })

  const createMutation = useMutation({
    mutationFn: (payload: RankForm) => progressionService.createRank(payload),
    onSuccess: (_res, payload) => {
      toast.success('Rang créé')
      logActivity({ type: 'rank', action: 'create', title: 'Rang créé', desc: payload.name, path: '/progression' })
      queryClient.invalidateQueries({ queryKey: ['ranks'] })
      closeForm()
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Échec de la création du rang'
      toast.error(msg)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RankForm }) => progressionService.updateRank(id, payload),
    onSuccess: (_res, { payload }) => {
      toast.success('Rang mis à jour')
      logActivity({ type: 'rank', action: 'update', title: 'Rang modifié', desc: payload.name, path: '/progression' })
      queryClient.invalidateQueries({ queryKey: ['ranks'] })
      closeForm()
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Échec de la mise à jour'
      toast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => progressionService.deleteRank(id),
    onSuccess: () => {
      toast.success('Rang supprimé')
      logActivity({ type: 'rank', action: 'delete', title: 'Rang supprimé', desc: deleteTarget?.name ?? 'Rang', path: '/progression' })
      queryClient.invalidateQueries({ queryKey: ['ranks'] })
      setDeleteTarget(null)
    },
    onError: () => toast.error('Échec de la suppression'),
  })

  const openCreate = () => {
    setEditTarget(null)
    reset({ name: '', minScore: 0, maxScore: 99 })
    setIsFormOpen(true)
  }

  const openEdit = (rank: Rank) => {
    setEditTarget(rank)
    reset({ name: rank.name, minScore: rank.minScore, maxScore: rank.maxScore })
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditTarget(null)
    reset()
  }

  const onSubmit = (data: RankForm) => {
    if (editTarget) updateMutation.mutate({ id: editTarget.id, payload: data })
    else createMutation.mutate(data)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={openCreate}>
          <Plus size={16} /> Nouveau rang
        </Button>
      </div>

      <Card>
        <div className="px-6 py-4 border-b border-cream-300">
          <h2 className="font-serif text-xl font-semibold text-ink-900">Paliers de rang</h2>
          <p className="text-xs text-ink-500 mt-0.5">Tous les rangs disponibles et leurs seuils de score</p>
        </div>

        {isLoading ? (
          <PageLoader />
        ) : !ranks?.length ? (
          <EmptyState
            icon={<Trophy size={28} />}
            title="Aucun rang configuré"
            description="Commencez par créer un premier palier."
            action={<Button onClick={openCreate}><Plus size={16} /> Créer un rang</Button>}
          />
        ) : (
          <div className="divide-y divide-cream-300">
            {ranks.map((rank, i) => (
              <div key={rank.id} className="flex items-center justify-between px-6 py-4 hover:bg-cream-200/40 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getTierGradient(rank.name)} flex items-center justify-center text-white text-xs font-bold shadow-brand`}>
                    {i + 1}
                  </div>
                  <div>
                    <p className="font-serif text-base font-semibold text-ink-900">{rank.name}</p>
                    <p className="text-xs text-ink-500">{rank.minScore} - {rank.maxScore} pts</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-serif text-2xl font-semibold text-gold-600 leading-none">
                      {rank.minScore.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-ink-400 uppercase tracking-wider mt-1">Score min</p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(rank)}>
                      <Pencil size={13} />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(rank)}>
                      <Trash2 size={13} className="text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Form modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={closeForm}
        title={editTarget ? 'Modifier le rang' : 'Nouveau rang'}
        size="sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Nom du rang"
            placeholder="Ex : Gold I, Platinum III..."
            error={errors.name?.message}
            {...register('name')}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Score min"
              type="number"
              min={0}
              error={errors.minScore?.message}
              {...register('minScore', { valueAsNumber: true })}
            />
            <Input
              label="Score max"
              type="number"
              min={0}
              error={errors.maxScore?.message}
              {...register('maxScore', { valueAsNumber: true })}
            />
          </div>
          <div className="flex gap-3 pt-1">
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
        title="Supprimer le rang"
        description={`Supprimer le rang « ${deleteTarget?.name} » ? Les utilisateurs associés perdront cette assignation.`}
        loading={deleteMutation.isPending}
      />
    </>
  )
}
