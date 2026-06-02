import { useNavigate } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import Button from '@/components/ui/Button'

export default function UnauthorizedPage() {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-cream-200 flex items-center justify-center p-4">
      <div className="flex flex-col items-center text-center gap-4 bg-cream-100 border border-cream-300 rounded-2xl shadow-brand-md p-8 max-w-sm">
        <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center">
          <ShieldX size={32} className="text-red-600" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-900 mb-1">Accès refusé</h1>
          <p className="text-sm text-ink-500 max-w-xs">
            Vous n'avez pas les privilèges administrateur pour accéder à ce tableau de bord.
          </p>
        </div>
        <Button variant="danger" onClick={handleLogout}>
          Retour à la connexion
        </Button>
      </div>
    </div>
  )
}
