import { useQuery } from '@tanstack/react-query'
import { Crown, Medal, Award, Trophy, Star, TrendingUp } from 'lucide-react'
import Card from '@/components/ui/Card'
import { PageLoader } from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { progressionService } from '@/services/progressionService'

const PODIUM_COLORS = ['from-amber-300 to-amber-500', 'from-slate-200 to-slate-400', 'from-orange-300 to-orange-500']
const PODIUM_ICONS = [
  <Crown size={18} className="text-amber-900" />,
  <Medal size={18} className="text-slate-700" />,
  <Award size={18} className="text-orange-900" />,
]

export default function LeaderboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: progressionService.getLeaderboard,
    retry: false,
  })

  const errorStatus = (error as { response?: { status?: number } })?.response?.status
  const isError = !!error && errorStatus !== 403

  const topByXP = data?.topByXP ?? []
  const topByRank = data?.topByRank ?? []

  return (
    <>
      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        <Card>
          <EmptyState
            icon={<Trophy size={28} />}
            title="Impossible de charger le classement"
            description="Vérifiez votre connexion au backend."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Podium top 3 by XP */}
          {topByXP.length >= 3 && (
            <Card className="p-6 overflow-hidden relative">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_rgba(212,162,76,0.12),_transparent_60%)]" />
              <div className="relative">
                <div className="text-center mb-6">
                  <h2 className="font-serif text-2xl font-semibold text-ink-900">🏆 Podium XP</h2>
                  <p className="text-xs text-ink-500 uppercase tracking-wider mt-1">Les 3 joueurs les plus expérimentés</p>
                </div>
                <div className="grid grid-cols-3 gap-4 items-end max-w-3xl mx-auto">
                  {/* 2nd */}
                  <div className="flex flex-col items-center">
                    <div className="relative mb-3">
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center text-cream-50 font-serif text-2xl shadow-brand-md"
                        style={{ background: topByXP[1].color || '#5C6B62' }}
                      >
                        {topByXP[1].username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 flex items-center justify-center shadow-brand">
                        <Medal size={15} className="text-slate-700" />
                      </div>
                    </div>
                    <p className="font-serif text-sm font-semibold text-ink-900 text-center truncate w-full">{topByXP[1].username ?? '—'}</p>
                    <p className="text-xs text-ink-500">Niv. {topByXP[1].level ?? '—'} · {topByXP[1].xp ?? 0} XP</p>
                    <div className="mt-3 w-full h-20 bg-gradient-to-t from-slate-200 to-slate-100 rounded-t-xl border-t-2 border-l border-r border-slate-300 flex items-start justify-center pt-2">
                      <span className="font-serif text-3xl font-bold text-slate-500">2</span>
                    </div>
                  </div>
                  {/* 1st */}
                  <div className="flex flex-col items-center">
                    <div className="relative mb-3">
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center text-cream-50 font-serif text-3xl shadow-brand-md ring-4 ring-gold-300"
                        style={{ background: topByXP[0].color || '#D4A24C' }}
                      >
                        {topByXP[0].username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-brand-md">
                        <Crown size={18} className="text-amber-900" />
                      </div>
                    </div>
                    <p className="font-serif text-base font-bold text-ink-900 text-center truncate w-full">{topByXP[0].username ?? '—'}</p>
                    <p className="text-xs text-gold-600 font-semibold">Niv. {topByXP[0].level ?? '—'} · {topByXP[0].xp ?? 0} XP</p>
                    <div className="mt-3 w-full h-28 bg-gradient-to-t from-amber-200 to-amber-100 rounded-t-xl border-t-2 border-l border-r border-amber-300 flex items-start justify-center pt-2">
                      <span className="font-serif text-4xl font-bold text-amber-600">1</span>
                    </div>
                  </div>
                  {/* 3rd */}
                  <div className="flex flex-col items-center">
                    <div className="relative mb-3">
                      <div
                        className="w-14 h-14 rounded-full flex items-center justify-center text-cream-50 font-serif text-xl shadow-brand"
                        style={{ background: topByXP[2].color || '#B8862C' }}
                      >
                        {topByXP[2].username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gradient-to-br from-orange-300 to-orange-500 flex items-center justify-center shadow-brand">
                        <Award size={13} className="text-orange-900" />
                      </div>
                    </div>
                    <p className="font-serif text-sm font-semibold text-ink-900 text-center truncate w-full">{topByXP[2].username ?? '—'}</p>
                    <p className="text-xs text-ink-500">Niv. {topByXP[2].level ?? '—'} · {topByXP[2].xp ?? 0} XP</p>
                    <div className="mt-3 w-full h-14 bg-gradient-to-t from-orange-200 to-orange-100 rounded-t-xl border-t-2 border-l border-r border-orange-300 flex items-start justify-center pt-2">
                      <span className="font-serif text-2xl font-bold text-orange-600">3</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top XP list */}
            <Card>
              <div className="px-6 py-4 border-b border-cream-300 flex items-center gap-2">
                <Star size={16} className="text-gold-600" />
                <h2 className="font-serif text-lg font-semibold text-ink-900">Top XP</h2>
                <span className="text-[10px] text-ink-400 uppercase tracking-wider ml-auto">10 premiers</span>
              </div>
              {!topByXP.length ? (
                <EmptyState icon={<Star size={24} />} title="Aucun joueur" description="Pas encore de données de niveau." />
              ) : (
                <div className="divide-y divide-cream-300">
                  {topByXP.map((entry, i) => (
                    <div key={entry.userId} className="flex items-center gap-3 px-6 py-3 hover:bg-cream-200/40 transition-colors">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-serif font-bold text-sm ${
                        i < 3
                          ? `bg-gradient-to-br ${PODIUM_COLORS[i]} text-white shadow-brand`
                          : 'bg-cream-200 text-ink-500'
                      }`}>
                        {i < 3 ? PODIUM_ICONS[i] : i + 1}
                      </span>
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-cream-50 font-serif text-xs shrink-0"
                        style={{ background: entry.color || '#2D5D4F' }}
                      >
                        {entry.username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink-900 truncate">{entry.username ?? '—'}</p>
                        <p className="text-xs text-ink-500">Niveau {entry.level ?? '—'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-serif text-lg font-semibold text-gold-600 leading-none">{(entry.xp ?? 0).toLocaleString()}</p>
                        <p className="text-[10px] text-ink-400 uppercase tracking-wider mt-1">XP</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Top Rank list */}
            <Card>
              <div className="px-6 py-4 border-b border-cream-300 flex items-center gap-2">
                <TrendingUp size={16} className="text-forest-600" />
                <h2 className="font-serif text-lg font-semibold text-ink-900">Top Classement en ligne</h2>
                <span className="text-[10px] text-ink-400 uppercase tracking-wider ml-auto">10 premiers</span>
              </div>
              {!topByRank.length ? (
                <EmptyState icon={<TrendingUp size={24} />} title="Aucun joueur classé" description="Pas encore de battles enregistrées." />
              ) : (
                <div className="divide-y divide-cream-300">
                  {topByRank.map((entry, i) => (
                    <div key={entry.userId} className="flex items-center gap-3 px-6 py-3 hover:bg-cream-200/40 transition-colors">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-serif font-bold text-sm ${
                        i < 3
                          ? `bg-gradient-to-br ${PODIUM_COLORS[i]} text-white shadow-brand`
                          : 'bg-cream-200 text-ink-500'
                      }`}>
                        {i < 3 ? PODIUM_ICONS[i] : i + 1}
                      </span>
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-cream-50 font-serif text-xs shrink-0"
                        style={{ background: entry.color || '#2D5D4F' }}
                      >
                        {entry.username?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink-900 truncate">{entry.username ?? '—'}</p>
                        <p className="text-xs text-ink-500 truncate">{entry.rank?.name ?? 'Sans rang'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-serif text-lg font-semibold text-forest-600 leading-none">{(entry.points ?? 0).toLocaleString()}</p>
                        <p className="text-[10px] text-ink-400 uppercase tracking-wider mt-1">pts</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
