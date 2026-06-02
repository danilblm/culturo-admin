import { useEffect } from 'react'

/**
 * Pre-fetches lazy-loaded page chunks shortly after the current page mounts.
 * Browser becomes idle after first paint → great moment to grab the next chunks.
 *
 * Call once at the top of a page that's likely to lead to others.
 */
export function usePrefetchRoutes(): void {
  useEffect(() => {
    // Wait until the browser is idle to avoid blocking the main thread
    const cb = () => {
      void import('@/pages/dashboard/DashboardPage')
      void import('@/pages/users/UsersPage')
      void import('@/pages/categories/CategoriesPage')
      void import('@/pages/quizzes/QuizzesPage')
      void import('@/pages/countries/CountriesPage')
      void import('@/pages/dashboard/ProgressionPage')
      void import('@/pages/leaderboard/LeaderboardPage')
      void import('@/pages/settings/SettingsPage')
    }

    if (typeof (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback === 'function') {
      (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(cb)
    } else {
      setTimeout(cb, 1000)
    }
  }, [])
}
