import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Compass } from 'lucide-react'
import Button from '@/components/ui/Button'
import Logo from '@/components/Logo'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-cream-200 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,_rgba(45,93,79,0.06),_transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,_rgba(212,162,76,0.08),_transparent_50%)]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative max-w-lg text-center"
      >
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 -m-4 bg-forest-200/40 rounded-full blur-2xl" />
            <div className="relative w-28 h-28 rounded-full bg-cream-50 border border-cream-300 shadow-brand-md flex items-center justify-center">
              <Logo size={96} />
            </div>
          </div>
        </div>

        <h1 className="font-serif text-7xl font-semibold text-forest-700 leading-none mb-2 tracking-tight">
          404
        </h1>
        <h2 className="font-serif text-2xl font-semibold text-ink-900 mb-3">
          Page introuvable
        </h2>
        <p className="text-sm text-ink-500 mb-8 max-w-sm mx-auto">
          La page que vous recherchez n'existe pas ou a été déplacée. Vérifiez l'URL ou retournez à l'accueil.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={() => navigate('/dashboard')} size="lg">
            <Home size={16} /> Retour au dashboard
          </Button>
          <Button variant="secondary" onClick={() => navigate(-1)} size="lg">
            <Compass size={16} /> Page précédente
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
