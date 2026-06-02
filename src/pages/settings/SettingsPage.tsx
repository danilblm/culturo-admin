import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Shield, User, Database, Bell, Key, Pencil, Save, X, Palette, Sun, Moon } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { userService } from '@/services/userService'
import { authService } from '@/services/authService'
import { formatDate } from '@/utils/format'

const profileSchema = z.object({
  username: z.string().min(2, 'Au moins 2 caractères').max(50, 'Trop long'),
  dateOfBirth: z.string().optional().or(z.literal('')),
})
type ProfileForm = z.infer<typeof profileSchema>

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const darkMode = useUIStore((s) => s.darkMode)
  const toggleDarkMode = useUIStore((s) => s.toggleDarkMode)
  const [editing, setEditing] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user?.username ?? '',
      dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: ProfileForm) => userService.updateMe({
      username: data.username,
      // Backend expects @IsDate — send ISO string only if provided
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString() : undefined,
    }),
    onSuccess: async () => {
      toast.success('Profil mis à jour')
      // Refresh user from backend
      try {
        const fresh = await authService.getMe()
        updateUser({ ...fresh, userType: user?.userType ?? 'admin' })
      } catch {
        // Silent — toast already shown
      }
      setEditing(false)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Échec de la mise à jour du profil'
      toast.error(msg)
    },
  })

  const startEdit = () => {
    reset({
      username: user?.username ?? '',
      dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
    })
    setEditing(true)
  }

  const cancelEdit = () => {
    setEditing(false)
    reset()
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Profile (editable) */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
                <User size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Profil admin</h3>
                <p className="text-xs text-ink-500 mt-0.5">Vos informations personnelles</p>
              </div>
            </div>
            {!editing && (
              <Button size="sm" variant="ghost" onClick={startEdit}>
                <Pencil size={13} /> Modifier
              </Button>
            )}
          </div>

          {!editing ? (
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Nom d'utilisateur", value: user?.username ?? '—' },
                { label: 'Email', value: user?.email ?? '—' },
                { label: 'Rôle', value: <Badge variant="success">{user?.userType ?? 'admin'}</Badge> },
                { label: 'Date de naissance', value: user?.dateOfBirth ? formatDate(user.dateOfBirth) : '—' },
                { label: 'Membre depuis', value: user?.createdAt ? formatDate(user.createdAt) : '—' },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-[10px] uppercase tracking-wider text-ink-400 mb-1">{item.label}</p>
                  <div className="text-sm font-medium text-ink-900">{item.value}</div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-4">
              <Input
                label="Nom d'utilisateur"
                placeholder="Ex : admin_user"
                error={errors.username?.message}
                {...register('username')}
              />
              <Input
                label="Date de naissance"
                type="date"
                error={errors.dateOfBirth?.message}
                {...register('dateOfBirth')}
              />
              <div className="text-xs text-ink-500 bg-cream-200/60 border border-cream-300 rounded-lg px-3 py-2">
                💡 Pour modifier votre email, utilisez l'endpoint <code className="font-mono text-forest-700">/updateemail</code> (vérification OTP requise).
              </div>
              <div className="flex gap-2 pt-1">
                <Button type="button" variant="secondary" className="flex-1" onClick={cancelEdit} disabled={updateMutation.isPending}>
                  <X size={14} /> Annuler
                </Button>
                <Button type="submit" className="flex-1" loading={updateMutation.isPending}>
                  <Save size={14} /> Enregistrer
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* Security */}
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
              <Shield size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Sécurité</h3>
              <p className="text-xs text-ink-500 mt-0.5">Authentification et contrôle d'accès</p>
            </div>
          </div>
          <div className="space-y-1">
            {[
              { label: 'Authentification JWT', status: 'Activée' },
              { label: 'Contrôle d\'accès par rôle', status: 'Activé' },
              { label: 'Dashboard admin uniquement', status: 'Protégé' },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2.5 border-b border-cream-300 last:border-0">
                <span className="text-sm text-ink-700">{item.label}</span>
                <Badge variant="success">{item.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* API Configuration */}
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
              <Database size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Configuration API</h3>
              <p className="text-xs text-ink-500 mt-0.5">Connexion au backend</p>
            </div>
          </div>
          <div className="bg-forest-900 rounded-lg p-3 font-mono text-xs text-cream-200 break-all">
            <p>URL de base : <span className="text-gold-300">{import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}</span></p>
            <p className="mt-1">Authentification : <span className="text-forest-200">Bearer Token (JWT)</span></p>
          </div>
          <p className="text-xs text-ink-500 mt-3">
            Configurez <code className="bg-cream-200 text-forest-700 px-1.5 py-0.5 rounded font-mono">VITE_API_URL</code> dans le fichier <code className="bg-cream-200 text-forest-700 px-1.5 py-0.5 rounded font-mono">.env</code>.
          </p>
        </Card>

        {/* Appearance — Dark mode toggle */}
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
              <Palette size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Apparence</h3>
              <p className="text-xs text-ink-500 mt-0.5">Thème de l'interface</p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-between p-3 bg-cream-200/50 hover:bg-cream-200 border border-cream-300 rounded-lg transition-colors group"
          >
            <div className="flex items-center gap-3">
              <span className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                darkMode ? 'bg-forest-900 text-gold-300' : 'bg-gold-300/30 text-gold-600'
              }`}>
                {darkMode ? <Moon size={18} /> : <Sun size={18} />}
              </span>
              <div className="text-left">
                <p className="text-sm font-medium text-ink-900">{darkMode ? 'Mode sombre' : 'Mode clair'}</p>
                <p className="text-xs text-ink-500">Cliquer pour basculer</p>
              </div>
            </div>
            {/* Toggle pill */}
            <div className={`relative w-11 h-6 rounded-full transition-colors ${
              darkMode ? 'bg-forest-600' : 'bg-cream-400'
            }`}>
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-cream-50 shadow-brand transition-transform ${
                darkMode ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </div>
          </button>
        </Card>

        {/* Notifications */}
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
              <Bell size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Notifications</h3>
              <p className="text-xs text-ink-500 mt-0.5">Toasts activés pour toutes les actions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-forest-500" />
            <span className="text-sm text-ink-700">Toasts activés</span>
          </div>
        </Card>

        {/* Environment */}
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center text-forest-700 shrink-0">
              <Key size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-semibold text-ink-900 leading-tight">Environnement</h3>
              <p className="text-xs text-ink-500 mt-0.5">Informations runtime</p>
            </div>
          </div>
          <div className="bg-forest-900 rounded-lg p-3 font-mono text-xs text-cream-200 space-y-1">
            <p>Mode : <span className="text-gold-300">{import.meta.env.MODE}</span></p>
            <p>Version : <span className="text-forest-200">1.0.0</span></p>
            <p>User-Agent : <span className="text-cream-200/60">{typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 60) + '…' : '—'}</span></p>
          </div>
        </Card>
      </div>
    </>
  )
}
