import { useEffect } from 'react'
import api from '@/api/axios'

/**
 * Pings the backend periodically to prevent free-tier hosting (Render)
 * from sleeping after 15 min of inactivity.
 *
 * Render free tier sleeps after ~15 min → cold start = 30-60s. By pinging
 * a lightweight endpoint every 14 min while the admin tab is open, we keep
 * the server warm.
 *
 * Call once at the root (e.g. inside AppShell, only when authenticated).
 */
export function useKeepBackendAlive(enabled = true): void {
  useEffect(() => {
    if (!enabled) return

    const PING_INTERVAL_MS = 14 * 60 * 1000 // 14 min

    const ping = () => {
      // Use a very lightweight, unauthenticated endpoint
      // (GET /api/category is public + cheap; falls back silently if it errors)
      api.get('/category').catch(() => {})
    }

    const interval = setInterval(ping, PING_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [enabled])
}
