import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import { PageLoader } from '@/components/ui/Spinner'
import { useUIStore } from '@/store/uiStore'
import { usePrefetchRoutes } from '@/hooks/usePrefetchRoutes'

// Per-route page header (title + subtitle). Kept here so the Topbar can stay
// mounted across navigations instead of each page re-declaring it.
const PAGE_META: Record<string, { title: string; subtitle?: string }> = {
  '/dashboard':   { title: 'Tableau de bord', subtitle: "Vue d'ensemble de la plateforme" },
  '/users':       { title: 'Utilisateurs', subtitle: 'Gérer les comptes inscrits' },
  '/categories':  { title: 'Catégories', subtitle: 'Gérer les catégories de quiz' },
  '/quizzes':     { title: 'Quiz', subtitle: 'Gérer les questions de quiz' },
  '/countries':   { title: 'Pays & Continents', subtitle: 'Gérer les pays et la géographie' },
  '/progression': { title: 'Classement', subtitle: 'Rangs des joueurs et seuils de score' },
  '/leaderboard': { title: 'Hall of Fame', subtitle: 'Les meilleurs joueurs Culturo' },
  '/settings':    { title: 'Paramètres', subtitle: 'Configuration de la plateforme & infos admin' },
}

/**
 * Persistent admin shell. Rendered ONCE as a layout route — Sidebar and Topbar
 * stay mounted while only the page content (the <Outlet />) swaps on navigation.
 * This avoids remounting the whole chrome on every page change.
 */
export default function AdminLayout() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  const { pathname } = useLocation()
  // Once any admin page is open, pre-download the other chunks during idle time.
  usePrefetchRoutes()

  const meta = PAGE_META[pathname] ?? { title: '' }

  return (
    <div className="min-h-screen bg-cream-200 text-ink-900">
      <Sidebar />
      <Topbar title={meta.title} subtitle={meta.subtitle} />
      <main
        style={{ marginLeft: collapsed ? 76 : 256 }}
        className="pt-20 min-h-screen transition-[margin] duration-200 ease-in-out"
      >
        <div className="p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
