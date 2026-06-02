import { cn } from '@/utils/cn'

interface CardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
}

export default function Card({ children, className, hover = false }: CardProps) {
  return (
    <div className={cn(
      'bg-cream-100 border border-cream-300 rounded-2xl shadow-brand',
      hover && 'hover:shadow-brand-md hover:border-cream-400 transition-all duration-200',
      className
    )}>
      {children}
    </div>
  )
}
