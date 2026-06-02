import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Users, AlertCircle, Mail, Calendar, Trophy, Search, ShieldCheck, ShieldOff,
  Star, Award, Download,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Tooltip from '@/components/ui/Tooltip'
import { PageLoader } from '@/components/ui/Spinner'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { useTableSort } from '@/components/ui/useTableSort'
import { userService } from '@/services/userService'
import { logActivity } from '@/store/activityStore'
import Input from '@/components/ui/Input'
import { formatDate } from '@/utils/format'
import { exportToCSV } from '@/utils/csv'
import type { User, UserType } from '@/types'

type UserSortKey = 'username' | 'email' | 'level' | 'createdAt' | 'role' | 'status'

export default function UsersPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [detailsTarget, setDetailsTarget] = useState<User | null>(null)
  const [roleTarget, setRoleTarget] = useState<{ user: User; newRole: UserType } | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: () => userService.getAll(0, 100),
    retry: false,
  })

  const { data: details, isLoading: detailsLoading } = useQuery({
    queryKey: ['user-details', detailsTarget?.id],
    queryFn: () => userService.getById(detailsTarget!.id),
    enabled: !!detailsTarget,
    retry: false,
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserType }) => userService.updateRole(id, role),
    onSuccess: (_, vars) => {
      toast.success(vars.role === 'admin' ? 'Utilisateur promu admin' : 'Utilisateur rétrogradé')
      logActivity({
        type: 'user',
        action: 'update',
        title: vars.role === 'admin' ? 'Utilisateur promu admin' : 'Rôle rétrogradé',
        desc: roleTarget?.user.username || roleTarget?.user.email || 'Utilisateur',
        path: '/users',
      })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setRoleTarget(null)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Échec de la modification du rôle'
      toast.error(msg)
    },
  })

  const errorStatus = (error as { response?: { status?: number } })?.response?.status
  const isForbidden = errorStatus === 403

  // Client-side search filter (backend doesn't expose a search param on /users/admin/all)
  const filteredUsers = (data?.data ?? []).filter(u => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      (u.username?.toLowerCase().includes(q) ?? false) ||
      u.email.toLowerCase().includes(q)
    )
  })

  // Sortable table
  const { sortedItems, sort, setSort } = useTableSort<User, UserSortKey>(filteredUsers, (u, key) => {
    switch (key) {
      case 'username': return u.username ?? ''
      case 'email': return u.email
      case 'level': return u.userLevel?.level ?? 0
      case 'createdAt': return u.createdAt
      case 'role': return u.userType ?? ''
      case 'status': return u.isActivate ? 1 : 0
    }
  })

  const handleExportCSV = () => {
    if (!sortedItems.length) { toast('Aucune donnée à exporter'); return }
    exportToCSV(
      `culturo-utilisateurs-${new Date().toISOString().slice(0, 10)}`,
      sortedItems.map((u) => ({
        id: u.id,
        username: u.username ?? '',
        email: u.email,
        role: u.userType ?? 'user',
        level: u.userLevel?.level ?? '',
        xp: u.userLevel?.xp ?? '',
        active: u.isActivate ? 'oui' : 'non',
        createdAt: u.createdAt,
      })),
      [
        { key: 'id', label: 'ID' },
        { key: 'username', label: "Nom d'utilisateur" },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Rôle' },
        { key: 'level', label: 'Niveau' },
        { key: 'xp', label: 'XP' },
        { key: 'active', label: 'Actif' },
        { key: 'createdAt', label: 'Inscrit le' },
      ],
    )
    toast.success('Export CSV téléchargé')
  }

  return (
    <>
      <div className="mb-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative max-w-md w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 z-10" />
          <Input
            placeholder="Rechercher par nom ou email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Tooltip content="Télécharger la liste au format CSV">
          <Button variant="secondary" size="sm" onClick={handleExportCSV}>
            <Download size={14} /> Exporter CSV
          </Button>
        </Tooltip>
      </div>

      <Card>
        {isLoading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : isForbidden ? (
          <div className="px-6 py-16 text-center">
            <AlertCircle size={32} className="text-gold-600 mx-auto mb-2" />
            <h3 className="font-serif text-lg font-semibold text-ink-900">Accès admin requis</h3>
          </div>
        ) : !filteredUsers.length ? (
          <div className="px-6 py-16 text-center">
            <Users size={32} className="text-forest-600 mx-auto mb-2" />
            <h3 className="font-serif text-lg font-semibold text-ink-900">Aucun utilisateur</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream-300 bg-cream-200/40">
                  <SortableHeader<UserSortKey> field="username" label="Utilisateur" sort={sort} onSort={setSort} />
                  <SortableHeader<UserSortKey> field="email" label="Email" sort={sort} onSort={setSort} className="hidden md:table-cell" />
                  <SortableHeader<UserSortKey> field="level" label="Niveau" sort={sort} onSort={setSort} className="hidden sm:table-cell" />
                  <SortableHeader<UserSortKey> field="role" label="Rôle" sort={sort} onSort={setSort} className="hidden lg:table-cell" />
                  <SortableHeader<UserSortKey> field="createdAt" label="Inscrit" sort={sort} onSort={setSort} className="hidden md:table-cell" />
                  <SortableHeader<UserSortKey> field="status" label="Statut" sort={sort} onSort={setSort} />
                  <th className="text-right px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-300">
                {sortedItems.map((user) => {
                  const isAdmin = user.userType === 'admin'
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-cream-200/40 transition-colors cursor-pointer"
                      onClick={() => setDetailsTarget(user)}
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center text-cream-50 font-serif text-sm shrink-0"
                            style={{ background: user.color || '#2D5D4F' }}
                          >
                            {user.username?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase() || '?'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-ink-900 font-medium truncate">{user.username ?? '—'}</p>
                            <p className="text-xs text-ink-500 truncate md:hidden">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 hidden md:table-cell text-ink-700 text-xs">
                        <span className="flex items-center gap-1.5"><Mail size={12} className="text-ink-400" />{user.email}</span>
                      </td>
                      <td className="px-6 py-3.5 hidden sm:table-cell text-ink-700 text-xs">
                        {user.userLevel ? (
                          <span className="flex items-center gap-1.5">
                            <Trophy size={12} className="text-gold-600" />
                            Niv. {user.userLevel.level} · {user.userLevel.xp} XP
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-3.5 hidden lg:table-cell">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
                          isAdmin
                            ? 'bg-forest-100 text-forest-700 border-forest-200'
                            : 'bg-cream-200 text-ink-500 border-cream-400'
                        }`}>
                          {isAdmin ? <ShieldCheck size={11} /> : null}
                          {isAdmin ? 'admin' : 'user'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 hidden md:table-cell text-ink-500 text-xs">
                        <span className="flex items-center gap-1.5">
                          <Calendar size={12} />
                          {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
                          user.isActivate
                            ? 'bg-forest-100 text-forest-700 border-forest-200'
                            : 'bg-cream-200 text-ink-500 border-cream-400'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${user.isActivate ? 'bg-forest-500' : 'bg-ink-400'}`} />
                          {user.isActivate ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          {isAdmin ? (
                            <Tooltip content="Rétrograder en utilisateur">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setRoleTarget({ user, newRole: 'user' })}
                              >
                                <ShieldOff size={14} className="text-red-600" />
                              </Button>
                            </Tooltip>
                          ) : (
                            <Tooltip content="Promouvoir admin">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setRoleTarget({ user, newRole: 'admin' })}
                              >
                                <ShieldCheck size={14} className="text-forest-600" />
                              </Button>
                            </Tooltip>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* User details modal */}
      <Modal
        isOpen={!!detailsTarget}
        onClose={() => setDetailsTarget(null)}
        title="Profil utilisateur"
        size="md"
      >
        {detailsLoading ? (
          <PageLoader />
        ) : details ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-cream-300">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-cream-50 font-serif text-2xl shrink-0 shadow-brand"
                style={{ background: details.color || '#2D5D4F' }}
              >
                {details.username?.charAt(0).toUpperCase() || details.email?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-2xl font-semibold text-ink-900 truncate">{details.username ?? '—'}</h3>
                {details.email && (
                  <p className="text-sm text-ink-500 truncate">{details.email}</p>
                )}
                <p className="text-[10px] text-ink-400 uppercase tracking-wider mt-1">
                  Membre depuis le {formatDate(details.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-cream-200/50 rounded-xl p-4 border border-cream-300">
                <div className="flex items-center gap-2 text-ink-500 text-xs uppercase tracking-wider mb-2">
                  <Star size={13} className="text-gold-600" /> Niveau
                </div>
                <p className="font-serif text-3xl font-semibold text-ink-900 leading-none">
                  {details.userLevel?.level ?? '—'}
                </p>
                <p className="text-xs text-ink-500 mt-1">
                  {details.userLevel?.xp ?? 0} XP
                </p>
              </div>
              <div className="bg-cream-200/50 rounded-xl p-4 border border-cream-300">
                <div className="flex items-center gap-2 text-ink-500 text-xs uppercase tracking-wider mb-2">
                  <Award size={13} className="text-forest-600" /> Rang en ligne
                </div>
                <p className="font-serif text-xl font-semibold text-ink-900 leading-none truncate">
                  {details.rankOnline?.[0]?.rank?.name ?? '—'}
                </p>
                <p className="text-xs text-ink-500 mt-1">
                  {details.rankOnline?.[0]?.points ?? 0} pts
                </p>
              </div>
            </div>

            <div className="bg-forest-900 rounded-lg p-3 font-mono text-xs text-cream-200 break-all">
              <p>ID : <span className="text-gold-300">{details.id}</span></p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-500 py-6 text-center">Impossible de charger le profil</p>
        )}
      </Modal>

      {/* Role change confirmation */}
      <ConfirmDialog
        isOpen={!!roleTarget}
        onClose={() => setRoleTarget(null)}
        onConfirm={() => roleTarget && roleMutation.mutate({ id: roleTarget.user.id, role: roleTarget.newRole })}
        title={roleTarget?.newRole === 'admin' ? 'Promouvoir admin' : 'Rétrograder en utilisateur'}
        description={
          roleTarget?.newRole === 'admin'
            ? `Donner les droits administrateur à « ${roleTarget?.user.username ?? roleTarget?.user.email} » ?`
            : `Retirer les droits administrateur à « ${roleTarget?.user.username ?? roleTarget?.user.email} » ?`
        }
        confirmLabel={roleTarget?.newRole === 'admin' ? 'Promouvoir' : 'Rétrograder'}
        loading={roleMutation.isPending}
      />
    </>
  )
}
