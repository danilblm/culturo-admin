import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: { value: number; label: string }
  delta?: { value: number; label: string }
  color?: 'forest' | 'gold' | 'sage' | 'terracotta' | 'olive'
  loading?: boolean
  index?: number
}

const colorMap = {
  forest: 'bg-forest-600 text-cream-50',
  gold: 'bg-gold-400 text-cream-50',
  sage: 'bg-forest-300 text-forest-800',
  terracotta: 'bg-orange-100 text-orange-700',
  olive: 'bg-amber-100 text-amber-700',
}

export default function StatCard({ title, value, icon, trend, delta, color = 'forest', loading, index = 0 }: StatCardProps) {
  if (loading) {
    return (
      <div className="bg-cream-100 border border-cream-300 rounded-2xl p-6 animate-pulse shadow-brand">
        <div className="flex items-center justify-between mb-4">
          <div className="h-3 w-24 bg-cream-300 rounded" />
          <div className="w-11 h-11 bg-cream-300 rounded-xl" />
        </div>
        <div className="h-9 w-20 bg-cream-300 rounded mb-2" />
        <div className="h-3 w-16 bg-cream-300 rounded" />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="bg-cream-100 border border-cream-300 rounded-2xl p-6 hover:shadow-brand-md hover:border-cream-400 transition-all duration-200 shadow-brand"
    >
      <div className="flex items-start justify-between mb-5">
        <p className="text-[11px] text-ink-500 font-semibold uppercase tracking-[0.12em]">{title}</p>
        <div className={cn(
          'w-11 h-11 rounded-xl flex items-center justify-center shadow-brand',
          colorMap[color]
        )}>
          {icon}
        </div>
      </div>
      <p className="font-serif text-4xl font-semibold text-ink-900 mb-1 leading-none">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {trend && (
        <p className={cn('text-xs mt-2', trend.value >= 0 ? 'text-forest-600' : 'text-red-600')}>
          {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% <span className="text-ink-400">{trend.label}</span>
        </p>
      )}
      {delta && delta.value > 0 && (
        <p className="text-xs mt-2 text-forest-600 font-medium">
          + {delta.value.toLocaleString()} <span className="text-ink-400 font-normal">{delta.label}</span>
        </p>
      )}
    </motion.div>
  )
}
