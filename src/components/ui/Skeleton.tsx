import { cn } from '@/utils/cn'

interface SkeletonProps {
  className?: string
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

export function Skeleton({ className, rounded = 'md' }: SkeletonProps) {
  const roundedClass = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    full: 'rounded-full',
  }[rounded]
  return (
    <div className={cn('animate-pulse bg-cream-300/70', roundedClass, className)} />
  )
}

/** Skeleton for a stat card */
export function StatCardSkeleton() {
  return (
    <div className="bg-cream-100 border border-cream-300 rounded-2xl p-5 shadow-brand">
      <div className="flex items-center justify-between mb-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="w-9 h-9" rounded="lg" />
      </div>
      <Skeleton className="h-9 w-24" />
    </div>
  )
}

/** Skeleton for a table row */
export function TableRowSkeleton({ cols = 4 }: { cols?: number }) {
  return (
    <tr className="border-b border-cream-300">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-6 py-4">
          <Skeleton className="h-4 w-3/4" />
        </td>
      ))}
    </tr>
  )
}

/** Skeleton for a generic card */
export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bg-cream-100 border border-cream-300 rounded-2xl p-5 shadow-brand space-y-3">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-3" />
      ))}
    </div>
  )
}

/** Skeleton for a list of N items (used in Users, Quizzes, etc.) */
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-cream-300 bg-cream-200/40">
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="text-left px-6 py-3">
                <Skeleton className="h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <TableRowSkeleton key={i} cols={cols} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
