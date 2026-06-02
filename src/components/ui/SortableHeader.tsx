import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { cn } from '@/utils/cn'
import type { SortState } from './useTableSort'

interface SortableHeaderProps<K extends string> {
  field: K
  label: string
  sort: SortState<K>
  onSort: (state: SortState<K>) => void
  align?: 'left' | 'right' | 'center'
  className?: string
}

export function SortableHeader<K extends string>({
  field, label, sort, onSort, align = 'left', className,
}: SortableHeaderProps<K>) {
  const isActive = sort.key === field
  const direction = isActive ? sort.direction : null

  const handleClick = () => {
    if (!isActive) onSort({ key: field, direction: 'asc' })
    else if (direction === 'asc') onSort({ key: field, direction: 'desc' })
    else onSort({ key: null, direction: null })
  }

  return (
    <th className={cn(
      'px-6 py-3 text-[10px] font-semibold text-ink-500 uppercase tracking-wider',
      align === 'left' && 'text-left',
      align === 'right' && 'text-right',
      align === 'center' && 'text-center',
      className,
    )}>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'inline-flex items-center gap-1 hover:text-forest-700 transition-colors cursor-pointer select-none',
          isActive && 'text-forest-700',
        )}
      >
        {label}
        {!isActive && <ChevronsUpDown size={11} className="opacity-50" />}
        {direction === 'asc' && <ChevronUp size={11} />}
        {direction === 'desc' && <ChevronDown size={11} />}
      </button>
    </th>
  )
}
