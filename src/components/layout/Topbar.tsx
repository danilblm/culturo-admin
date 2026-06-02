import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  Bell, Search, LayoutDashboard, Users, BookOpen, Zap, Globe, Trophy, Settings,
  CornerDownLeft, Inbox, Crown, UserPlus, TrendingUp, Layers, Upload, Pencil, Trash2,
} from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { useActivityStore, type ActivityType, type ActivityAction } from '@/store/activityStore'
import { userService } from '@/services/userService'

// Icon per activity type, shown in the notification feed.
const ACTIVITY_ICON: Record<ActivityType, React.ReactNode> = {
  quiz: <Zap size={15} />,
  category: <BookOpen size={15} />,
  country: <Globe size={15} />,
  continent: <Layers size={15} />,
  rank: <Trophy size={15} />,
  user: <Users size={15} />,
  import: <Upload size={15} />,
}

// Small overlay icon hinting the action (create / update / delete).
const ACTION_BADGE: Record<ActivityAction, React.ReactNode> = {
  create: <UserPlus size={9} />,
  update: <Pencil size={9} />,
  delete: <Trash2 size={9} />,
}

// localStorage key tracking the last time the admin opened the notifications panel.
// Anything newer than this timestamp counts as "unread" → drives the bell badge.
const NOTIF_SEEN_KEY = 'culturo-notif-seen'

interface NotificationItem {
  id: string
  icon: React.ReactNode
  actionBadge?: React.ReactNode
  title: string
  desc: string
  label: string
  createdAt: number
  path: string
  pinned?: boolean
}

// Compact French relative-time formatter ("il y a 3 h", "il y a 2 j"…)
function relativeTime(dateStr: string): string {
  const ts = new Date(dateStr).getTime()
  if (Number.isNaN(ts)) return ''
  const mins = Math.floor((Date.now() - ts) / 60000)
  if (mins < 1) return "à l'instant"
  if (mins < 60) return `il y a ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `il y a ${days} j`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return `il y a ${weeks} sem`
  return `il y a ${Math.floor(days / 30)} mois`
}

interface TopbarProps {
  title: string
  subtitle?: string
}

interface SearchItem {
  label: string
  path: string
  icon: React.ReactNode
  keywords: string
}

const SEARCH_ITEMS: SearchItem[] = [
  { label: 'Tableau de bord', path: '/dashboard', icon: <LayoutDashboard size={15} />, keywords: 'dashboard tableau accueil home stats' },
  { label: 'Utilisateurs', path: '/users', icon: <Users size={15} />, keywords: 'users utilisateurs comptes membres' },
  { label: 'Catégories', path: '/categories', icon: <BookOpen size={15} />, keywords: 'categories thèmes thematiques' },
  { label: 'Quiz', path: '/quizzes', icon: <Zap size={15} />, keywords: 'quiz questions questionnaire' },
  { label: 'Pays', path: '/countries', icon: <Globe size={15} />, keywords: 'pays countries continent continents géographie' },
  { label: 'Rangs', path: '/progression', icon: <Trophy size={15} />, keywords: 'rangs ranks progression paliers tiers' },
  { label: 'Palmarès', path: '/leaderboard', icon: <Crown size={15} />, keywords: 'hall of fame leaderboard classement podium top joueurs palmares' },
  { label: 'Paramètres', path: '/settings', icon: <Settings size={15} />, keywords: 'paramètres settings réglages config compte profil' },
]

export default function Topbar({ title, subtitle }: TopbarProps) {
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [lastSeen, setLastSeen] = useState<number>(() => {
    const v = localStorage.getItem(NOTIF_SEEN_KEY)
    return v ? Number(v) : 0
  })
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const notifWrapRef = useRef<HTMLDivElement>(null)

  // Real notification data — no dedicated backend endpoint exists, so we build an
  // admin activity feed from data the API does expose: recent signups + weekly stats.
  const { data: recentUsers } = useQuery({
    queryKey: ['users', 'recent-activity'],
    queryFn: () => userService.getAll(0, 10).then((r) => r.data).catch(() => []),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const { data: adminStats } = useQuery({
    queryKey: ['users', 'admin-stats'],
    queryFn: () => userService.getAdminStats().catch(() => null),
    retry: false,
  })

  // Admin's own actions performed in this dashboard (create quiz, category…).
  const activityEvents = useActivityStore((s) => s.events)

  const notifications = useMemo<NotificationItem[]>(() => {
    const pinned: NotificationItem[] = []
    const feed: NotificationItem[] = []

    // Weekly summary, pinned at the top (if the stats endpoint returned a count)
    if (adminStats?.newThisWeek && adminStats.newThisWeek > 0) {
      pinned.push({
        id: 'summary-week',
        icon: <TrendingUp size={15} />,
        title: `${adminStats.newThisWeek} nouvel${adminStats.newThisWeek > 1 ? 's' : ''} utilisateur${adminStats.newThisWeek > 1 ? 's' : ''}`,
        desc: 'Inscriptions cette semaine',
        label: 'Cette semaine',
        createdAt: 0, // pinned item — never sorted or counted as unread
        path: '/users',
        pinned: true,
      })
    }

    // The admin's own dashboard actions
    for (const e of activityEvents) {
      feed.push({
        id: e.id,
        icon: ACTIVITY_ICON[e.type],
        actionBadge: ACTION_BADGE[e.action],
        title: e.title,
        desc: e.desc,
        label: relativeTime(new Date(e.createdAt).toISOString()),
        createdAt: e.createdAt,
        path: e.path,
      })
    }

    // Most recent registrations (sorted client-side to be order-independent)
    const sorted = [...(recentUsers ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    for (const u of sorted.slice(0, 6)) {
      feed.push({
        id: `user-${u.id}`,
        icon: <UserPlus size={15} />,
        title: 'Nouvel utilisateur',
        desc: u.username || u.email,
        label: relativeTime(u.createdAt),
        createdAt: new Date(u.createdAt).getTime(),
        path: '/users',
      })
    }

    feed.sort((a, b) => b.createdAt - a.createdAt)
    return [...pinned, ...feed]
  }, [recentUsers, adminStats, activityEvents])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.pinned && n.createdAt > lastSeen).length,
    [notifications, lastSeen],
  )

  const toggleNotif = () => {
    setNotifOpen((open) => {
      const next = !open
      if (next) {
        const now = Date.now()
        setLastSeen(now)
        localStorage.setItem(NOTIF_SEEN_KEY, String(now))
      }
      return next
    })
  }

  const handleNotifClick = (item: NotificationItem) => {
    setNotifOpen(false)
    navigate(item.path)
  }

  // Filter pages by query
  const results = useMemo(() => {
    if (!query.trim()) return SEARCH_ITEMS
    const q = query.toLowerCase().trim()
    return SEARCH_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.keywords.includes(q),
    )
  }, [query])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Ctrl+K / Cmd+K shortcut to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        const input = searchWrapRef.current?.querySelector('input')
        input?.focus()
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setNotifOpen(false)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const handleSelect = (item: SearchItem) => {
    navigate(item.path)
    setQuery('')
    setSearchOpen(false)
    setActiveIndex(0)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!searchOpen || !results.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i - 1 + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      handleSelect(results[activeIndex])
    }
  }

  return (
    <header
      className="fixed top-0 right-0 z-30 flex items-center justify-between h-20 px-8 bg-cream-200/85 backdrop-blur-md border-b border-cream-300 transition-all duration-200"
      style={{ left: collapsed ? 76 : 256 }}
    >
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-900 leading-none">{title}</h1>
        {subtitle && <p className="text-xs text-ink-500 mt-1.5 uppercase tracking-wider">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Searchbar with command palette */}
        <div ref={searchWrapRef} className="relative hidden md:block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 z-10" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); setActiveIndex(0) }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher..."
            className="w-56 bg-cream-50 border border-cream-400 text-ink-900 rounded-lg pl-9 pr-14 py-2 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40 focus:w-64 transition-all"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-ink-400 bg-cream-200 border border-cream-400 rounded px-1.5 py-0.5 font-mono">
            Ctrl K
          </kbd>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-2 w-80 bg-cream-50 border border-cream-300 rounded-xl shadow-brand-md overflow-hidden z-50"
              >
                <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-ink-400 border-b border-cream-300 bg-cream-100">
                  Navigation rapide
                </div>
                <div className="max-h-72 overflow-y-auto scrollbar-thin py-1">
                  {results.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-ink-500">
                      Aucun résultat pour « {query} »
                    </div>
                  ) : (
                    results.map((item, i) => (
                      <button
                        key={item.path}
                        onMouseEnter={() => setActiveIndex(i)}
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm text-left transition-colors ${
                          i === activeIndex
                            ? 'bg-forest-100 text-forest-700'
                            : 'text-ink-700 hover:bg-cream-100'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          i === activeIndex ? 'bg-forest-600 text-cream-50' : 'bg-cream-200 text-forest-700'
                        }`}>
                          {item.icon}
                        </span>
                        <span className="flex-1 font-medium">{item.label}</span>
                        {i === activeIndex && (
                          <CornerDownLeft size={12} className="text-forest-700" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notifications dropdown */}
        <div ref={notifWrapRef} className="relative">
          <button
            onClick={toggleNotif}
            aria-label="Notifications"
            className="relative p-2.5 rounded-lg text-ink-500 hover:text-forest-700 hover:bg-cream-100 transition-colors border border-transparent hover:border-cream-400"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-gold-500 text-cream-50 text-[10px] font-semibold leading-none flex items-center justify-center shadow-brand">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-2 w-80 bg-cream-50 border border-cream-300 rounded-xl shadow-brand-md overflow-hidden z-50"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-cream-300 bg-cream-100">
                  <h3 className="font-serif text-base font-semibold text-ink-900">Notifications</h3>
                  <span className="text-[10px] text-ink-400 uppercase tracking-wider">Activité récente</span>
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="w-12 h-12 mx-auto rounded-full bg-cream-200 flex items-center justify-center mb-3">
                      <Inbox size={20} className="text-ink-400" />
                    </div>
                    <p className="text-sm font-medium text-ink-700">Aucune notification</p>
                    <p className="text-xs text-ink-500 mt-1 max-w-[220px] mx-auto">
                      Les nouvelles inscriptions apparaîtront ici.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="max-h-80 overflow-y-auto scrollbar-thin py-1">
                      {notifications.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleNotifClick(item)}
                          className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-cream-100 transition-colors"
                        >
                          <span className="relative w-8 h-8 mt-0.5 shrink-0 rounded-lg bg-forest-100 text-forest-700 flex items-center justify-center">
                            {item.icon}
                            {item.actionBadge && (
                              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-gold-500 text-cream-50 flex items-center justify-center shadow-brand">
                                {item.actionBadge}
                              </span>
                            )}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium text-ink-800 truncate">{item.title}</span>
                            <span className="block text-xs text-ink-500 truncate">{item.desc}</span>
                          </span>
                          <span className="text-[10px] text-ink-400 shrink-0 whitespace-nowrap mt-0.5">{item.label}</span>
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => { setNotifOpen(false); navigate('/users') }}
                      className="w-full px-4 py-2.5 text-xs font-medium text-forest-700 hover:bg-cream-100 border-t border-cream-300 transition-colors"
                    >
                      Voir tous les utilisateurs
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User chip */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-cream-400">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shadow-brand"
            style={{ background: user?.color || '#2D5D4F' }}
          >
            <span className="text-cream-50 text-sm font-serif font-semibold">
              {user?.username?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'A'}
            </span>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-ink-900 leading-tight">{user?.username || 'Admin'}</p>
            <p className="text-[10px] text-ink-500 uppercase tracking-wider mt-0.5">Administrateur</p>
          </div>
        </div>
      </div>
    </header>
  )
}
