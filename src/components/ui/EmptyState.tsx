import { cn } from '@/utils/cn'

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export default function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mb-4 text-forest-600">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl font-semibold text-ink-900 mb-1">{title}</h3>
      {description && <p className="text-sm text-ink-500 mb-4 max-w-xs">{description}</p>}
      {action}
    </div>
  )
}
