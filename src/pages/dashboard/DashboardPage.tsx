import { lazy, Suspense, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, Zap, BookOpen, Globe, Trophy, TrendingUp, Swords } from 'lucide-react'
import StatCard from '@/components/shared/StatCard'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { adminService } from '@/services/adminService'
import { countryService } from '@/services/countryService'
import { progressionService } from '@/services/progressionService'
import { userService } from '@/services/userService'
import { capitalizeWords } from '@/utils/format'

// Charts pull in the heavy recharts bundle — load them lazily so the
// dashboard shell (stat cards, quick stats) paints immediately.
const ContinentPieChart = lazy(() => import('./charts/ContinentPieChart'))
const TopCategoriesBarChart = lazy(() => import('./charts/TopCategoriesBarChart'))

// Placeholder shown while a chart's chunk is streaming in.
function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      className="w-full rounded-xl bg-cream-200/50 animate-pulse"
      style={{ height }}
    />
  )
}

// Color palette for the continent pie chart (matches the brand)
const CONTINENT_COLORS = [
  '#2D5D4F', // forest-600
  '#D4A24C', // gold-400
  '#5E907D', // forest-400
  '#B8862C', // gold-500
  '#3D7361', // forest-500
  '#E5C078', // gold-300
  '#234A3F', // forest-700
]

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminService.getGlobalStats,
    retry: false,
  })

  const { data: countries, isLoading: countriesLoading } = useQuery({
    queryKey: ['countries'],
    queryFn: () => countryService.getAllCountries().catch(() => []),
    retry: false,
  })

  const { data: ranks, isLoading: ranksLoading } = useQuery({
    queryKey: ['ranks'],
    queryFn: () => progressionService.getRanks().catch(() => []),
    retry: false,
  })

  // Additional user stats: newThisWeek (not exposed by /admin/stats)
  const { data: userStats } = useQuery({
    queryKey: ['users', 'admin-stats'],
    queryFn: () => userService.getAdminStats().catch(() => null),
    retry: false,
  })

  const statsForbidden = (statsError as { response?: { status?: number } })?.response?.status === 403
  const loading = statsLoading || countriesLoading || ranksLoading

  const overview = stats?.overview
  // Capitalize category names for display (e.g. "culture" → "Culture").
  const topCategories = useMemo(
    () => (stats?.content?.topCategories ?? []).map((c) => ({ ...c, name: capitalizeWords(c.name) })),
    [stats],
  )

  // Real breakdown of countries by continent (computed from /country response)
  const continentBreakdown = useMemo(() => {
    if (!countries?.length) return []
    const counts = new Map<string, number>()
    for (const c of countries) {
      const name = c.continent?.name ?? 'Sans continent'
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }, [countries])

  return (
    <>
      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        <StatCard
          title="Utilisateurs"
          value={overview?.totalUsers ?? 0}
          icon={<Users size={20} />}
          color="forest"
          loading={loading}
          index={0}
          delta={userStats?.newThisWeek ? { value: userStats.newThisWeek, label: 'cette semaine' } : undefined}
        />
        <StatCard
          title="Quiz"
          value={overview?.totalQuizzes ?? 0}
          icon={<Zap size={20} />}
          color="gold"
          loading={loading}
          index={1}
        />
        <StatCard
          title="Catégories"
          value={overview?.totalCategories ?? 0}
          icon={<BookOpen size={20} />}
          color="sage"
          loading={loading}
          index={2}
        />
        <StatCard
          title="Pays"
          value={countries?.length ?? 0}
          icon={<Globe size={20} />}
          color="terracotta"
          loading={loading}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Countries by continent — real backend data */}
        <Card className="xl:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink-900">Distribution géographique</h2>
              <p className="text-xs text-ink-500 mt-1 uppercase tracking-wider">Pays par continent · données réelles</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-500">
              <Globe size={14} className="text-forest-600" />
              <span className="font-medium">{countries?.length ?? 0} pays</span>
            </div>
          </div>
          {!continentBreakdown.length ? (
            <EmptyState
              icon={<Globe size={28} />}
              title="Aucune donnée"
              description="Aucun pays disponible dans la base."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <Suspense fallback={<ChartSkeleton height={260} />}>
                <ContinentPieChart data={continentBreakdown} colors={CONTINENT_COLORS} />
              </Suspense>
              <div className="space-y-1.5">
                {continentBreakdown.map((entry, i) => {
                  const total = continentBreakdown.reduce((sum, e) => sum + e.value, 0)
                  const pct = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0'
                  return (
                    <div key={entry.name} className="flex items-center justify-between gap-3 py-1.5 px-2 rounded-md hover:bg-cream-200/40 transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-sm shrink-0"
                          style={{ background: CONTINENT_COLORS[i % CONTINENT_COLORS.length] }}
                        />
                        <span className="text-sm text-ink-700 truncate">{entry.name}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-serif text-sm font-semibold text-ink-900">{entry.value}</span>
                        <span className="text-[10px] text-ink-400 ml-1.5">{pct}%</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Quick stats */}
        <Card className="p-6">
          <h2 className="font-serif text-xl font-semibold text-ink-900 mb-1">Aperçu rapide</h2>
          <p className="text-xs text-ink-500 uppercase tracking-wider mb-5">Statistiques clés</p>
          <div className="space-y-1">
            {[
              { icon: <Users size={15} />, label: 'Actifs aujourd\'hui', value: overview?.activeUsersToday ?? '—', color: 'bg-forest-100 text-forest-700' },
              { icon: <TrendingUp size={15} />, label: 'Parties totales', value: overview?.totalGamesPlayed ?? '—', color: 'bg-forest-100 text-forest-700' },
              { icon: <Zap size={15} />, label: 'Parties solo', value: overview?.totalSoloGames ?? '—', color: 'bg-gold-300/30 text-gold-600' },
              { icon: <Swords size={15} />, label: 'Battles', value: overview?.totalBattles ?? '—', color: 'bg-gold-300/30 text-gold-600' },
              { icon: <Globe size={15} />, label: 'Pays disponibles', value: countries?.length ?? '—', color: 'bg-orange-100 text-orange-700' },
              { icon: <Trophy size={15} />, label: 'Rangs configurés', value: ranks?.length ?? '—', color: 'bg-gold-300/30 text-gold-600' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-cream-300 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>{item.icon}</span>
                  <span className="text-sm text-ink-700">{item.label}</span>
                </div>
                <span className="font-serif text-lg font-semibold text-ink-900">
                  {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top categories from backend */}
      <Card className="mt-5 p-6">
        <div className="mb-5">
          <h2 className="font-serif text-xl font-semibold text-ink-900">Catégories populaires</h2>
          <p className="text-xs text-ink-500 mt-0.5 uppercase tracking-wider">Quiz et parties par catégorie</p>
        </div>
        {statsForbidden ? (
          <EmptyState icon={<BookOpen size={28} />} title="Accès admin requis" description="L'endpoint /admin/stats nécessite un compte administrateur." />
        ) : !topCategories.length ? (
          <EmptyState icon={<BookOpen size={28} />} title="Aucune donnée" description="Aucune catégorie active pour le moment." />
        ) : (
          <Suspense fallback={<ChartSkeleton height={220} />}>
            <TopCategoriesBarChart data={topCategories} />
          </Suspense>
        )}
      </Card>
    </>
  )
}
