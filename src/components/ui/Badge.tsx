import { cn } from '@/utils/cn'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple'
  className?: string
}

const variantStyles = {
  default: 'bg-cream-200 text-ink-700 border-cream-400',
  success: 'bg-forest-100 text-forest-700 border-forest-200',
  warning: 'bg-gold-300/30 text-gold-600 border-gold-300/60',
  danger: 'bg-red-100 text-red-700 border-red-200',
  info: 'bg-forest-50 text-forest-600 border-forest-200',
  purple: 'bg-forest-100 text-forest-700 border-forest-200',
}

export default function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
      variantStyles[variant],
      className
    )}>
      {children}
    </span>
  )
}
