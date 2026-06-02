import { forwardRef } from 'react'
import { cn } from '@/utils/cn'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
  placeholder?: string
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-sm font-medium text-ink-700">{label}</label>
        )}
        <select
          ref={ref}
          className={cn(
            'w-full bg-cream-50 border border-cream-400 text-ink-900 rounded-lg px-3 py-2 text-sm',
            'focus:outline-none focus:ring-2 focus:ring-forest-500/30 focus:border-forest-500/40',
            'transition-all duration-200 appearance-none cursor-pointer',
            error && 'border-red-300',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" className="text-ink-400">{placeholder}</option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-ink-900">
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    )
  }
)

Select.displayName = 'Select'
export default Select
