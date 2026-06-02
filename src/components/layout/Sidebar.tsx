import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Users, BookOpen, Globe, Settings,
  ChevronLeft, ChevronRight, Trophy, LogOut, Zap, Crown,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/utils/cn'
import Logo from '@/components/Logo'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/users', icon: Users, label: 'Utilisateurs' },
  { to: '/categories', icon: BookOpen, label: 'Catégories' },
  { to: '/quizzes', icon: Zap, label: 'Quiz' },
  { to: '/countries', icon: Globe, label: 'Pays' },
  { to: '/progression', icon: Trophy, label: 'Rangs' },
  { to: '/leaderboard', icon: Crown, label: 'Palmarès' },
  { to: '/settings', icon: Settings, label: 'Paramètres' },
]

export default function Sidebar() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  const toggle = useUIStore((s) => s.toggleSidebar)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside
      style={{ width: collapsed ? 76 : 256 }}
      className="flex flex-col h-screen bg-cream-100 border-r border-cream-300 fixed left-0 top-0 z-40 overflow-hidden transition-[width] duration-200 ease-in-out"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-20 border-b border-cream-300 shrink-0">
        <div className="relative shrink-0">
          <div className="absolute inset-0 bg-forest-200/40 rounded-full blur-md" />
          <div className="relative w-12 h-12 rounded-full bg-cream-50 border border-cream-300 flex items-center justify-center shadow-brand">
            <Logo size={40} />
          </div>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden"
            >
              <p className="font-serif text-xl font-semibold text-forest-700 leading-none">Culturo</p>
              <p className="text-[10px] text-ink-500 uppercase tracking-[0.15em] mt-1">Panneau admin</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-5 overflow-y-auto scrollbar-thin space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group relative',
              isActive
                ? 'bg-forest-600 text-cream-50 shadow-brand'
                : 'text-ink-500 hover:text-forest-700 hover:bg-cream-200/70'
            )}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={cn('shrink-0', isActive ? 'text-cream-50' : 'text-ink-400 group-hover:text-forest-600')} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {collapsed && (
                  <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-forest-800 text-cream-100 text-xs rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap shadow-brand-md transition-opacity z-50">
                    {label}
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User info + logout */}
      <div className="px-3 pb-4 border-t border-cream-300 pt-3 space-y-1 shrink-0">
        {user && !collapsed && (
          <div className="flex items-center gap-3 px-3 py-2.5 mb-1 bg-cream-200/50 rounded-xl">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-cream-50 font-serif text-base shrink-0"
              style={{ background: user.color || '#2D5D4F' }}
            >
              {user.username?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink-900 truncate">{user.username}</p>
              <p className="text-[10px] text-ink-500 truncate">{user.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-ink-500 hover:text-red-600 hover:bg-red-50 transition-all duration-150 group"
        >
          <LogOut size={18} className="shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="whitespace-nowrap"
              >
                Déconnexion
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Toggle button */}
      <button
        onClick={toggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-cream-100 border border-cream-400 flex items-center justify-center text-ink-500 hover:text-forest-700 hover:bg-cream-50 hover:border-forest-300 transition-colors shadow-brand"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}
