import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Mail, Lock } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/store/authStore'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import LogoComponent from '@/components/Logo'

const schema = z.object({
  email: z.string().email('Adresse e-mail invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user, setAuth } = useAuthStore()

  useEffect(() => {
    if (isAuthenticated && user?.userType === 'admin') {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, user, navigate])

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const loginMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await authService.login(data)
      return res
    },
    onSuccess: async (res) => {
      const token = res.accessToken
      if (!token) {
        toast.error('Aucun token reçu du serveur')
        return
      }

      // Set token first so getMe() can use it (placeholder user, will be replaced)
      useAuthStore.getState().setAuth(
        { id: '', email: '', userType: 'admin', createdAt: '' },
        token,
      )

      // Fetch profile + admin probe IN PARALLEL (saves ~half the wait time)
      // Note: /users/getme strips `userType`, so we probe /admin/stats to detect admin role.
      const [profileResult, adminResult] = await Promise.allSettled([
        authService.getMe(),
        authService.checkAdminAccess(),
      ])

      if (profileResult.status === 'rejected') {
        toast.error('Impossible de récupérer le profil utilisateur')
        useAuthStore.getState().logout()
        return
      }

      const userData = profileResult.value
      const isAdmin = adminResult.status === 'fulfilled' ? adminResult.value : false
      const requireAdmin = import.meta.env.VITE_REQUIRE_ADMIN === 'true'

      if (!isAdmin && requireAdmin) {
        toast.error('Accès refusé. Privilèges administrateur requis.')
        useAuthStore.getState().logout()
        navigate('/unauthorized')
        return
      }

      // Persist userType locally so ProtectedRoute lets the user through
      setAuth({ ...userData, userType: isAdmin ? 'admin' : 'user' }, token)

      // Pre-download the most-used page chunks so navigation feels instant
      // (fire-and-forget — doesn't block the redirect)
      void import('@/pages/dashboard/DashboardPage')
      void import('@/pages/users/UsersPage')
      void import('@/pages/quizzes/QuizzesPage')

      toast.success(`Bienvenue, ${userData.username ?? userData.email} !`)
      navigate('/dashboard')
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Échec de la connexion'
      toast.error(msg)
    },
  })

  return (
    <div className="min-h-screen bg-cream-200 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,_rgba(45,93,79,0.06),_transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,_rgba(212,162,76,0.08),_transparent_50%)]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative mb-6">
            {/* Soft halo */}
            <div className="absolute inset-0 -m-4 bg-forest-200/40 rounded-full blur-2xl" />
            <div className="absolute inset-0 -m-2 bg-gold-300/30 rounded-full blur-xl" />
            {/* Logo on cream disc */}
            <div className="relative w-36 h-36 rounded-full bg-cream-50 border border-cream-300 shadow-brand-md flex items-center justify-center">
              <LogoComponent size={120} />
            </div>
          </div>
          <h1 className="font-serif text-4xl font-semibold text-ink-900">Culturo</h1>
          <p className="text-xs text-ink-500 uppercase tracking-[0.2em] mt-2">Panneau d'administration</p>
        </div>

        {/* Form */}
        <div className="bg-cream-100 border border-cream-300 rounded-2xl p-8 shadow-brand-md">
          <form onSubmit={handleSubmit((data) => loginMutation.mutate(data))} className="space-y-5">
            <Input
              label="Email"
              type="email"
              placeholder="admin@culturo.com"
              icon={<Mail size={15} />}
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              icon={<Lock size={15} />}
              error={errors.password?.message}
              {...register('password')}
            />
            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              loading={loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Connexion en cours…' : 'Connexion'}
            </Button>
            {loginMutation.isPending && (
              <p className="text-[11px] text-ink-500 text-center mt-1">
                ⏳ Le serveur peut mettre jusqu'à 30 secondes à démarrer (hébergement gratuit Render)
              </p>
            )}
          </form>
        </div>

        <p className="text-center text-xs text-ink-400 mt-6 uppercase tracking-wider">
          Accès réservé aux administrateurs
        </p>
      </motion.div>
    </div>
  )
}
