import { useEffect } from 'react'
import { useUIStore } from '@/store/uiStore'

/**
 * Applies/removes the `dark` class on <html> based on the UI store.
 * Mount once at the root of the app.
 */
export function useTheme(): void {
  const darkMode = useUIStore((s) => s.darkMode)

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) root.classList.add('dark')
    else root.classList.remove('dark')
  }, [darkMode])
}
