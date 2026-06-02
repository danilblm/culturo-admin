import { useState, useMemo } from 'react'

export type SortDirection = 'asc' | 'desc' | null

export interface SortState<K extends string = string> {
  key: K | null
  direction: SortDirection
}

/** Hook: returns sorted items + sort state setter for a table. */
export function useTableSort<T, K extends string>(
  items: T[],
  getValue: (item: T, key: K) => string | number | null | undefined,
  defaultSort?: SortState<K>,
) {
  const [sort, setSort] = useState<SortState<K>>(defaultSort ?? { key: null, direction: null })

  const sortedItems = useMemo(() => {
    if (!sort.key || !sort.direction) return items
    const key = sort.key
    return [...items].sort((a, b) => {
      const av = getValue(a, key)
      const bv = getValue(b, key)
      // Null/undefined always sort to the end
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.direction === 'asc' ? av - bv : bv - av
      }
      const sa = String(av).toLowerCase()
      const sb = String(bv).toLowerCase()
      if (sa < sb) return sort.direction === 'asc' ? -1 : 1
      if (sa > sb) return sort.direction === 'asc' ? 1 : -1
      return 0
    })
  }, [items, sort, getValue])

  return { sortedItems, sort, setSort }
}
