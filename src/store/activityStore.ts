import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Client-side admin activity log.
 *
 * The backend has NO notifications/events endpoint, so we cannot be *pushed*
 * server-side events (e.g. "a player finished a battle"). What we CAN do is
 * record the admin's own actions performed in this dashboard (creating a quiz,
 * a category, changing a role…) and surface them in the notification bell.
 *
 * Persisted to localStorage so the feed survives reloads and is shared across
 * tabs of the same browser.
 */

export type ActivityType =
  | 'quiz'
  | 'category'
  | 'country'
  | 'continent'
  | 'rank'
  | 'user'
  | 'import'

export type ActivityAction = 'create' | 'update' | 'delete'

export interface ActivityEvent {
  id: string
  type: ActivityType
  action: ActivityAction
  title: string
  desc: string
  path: string
  createdAt: number
}

interface ActivityStore {
  events: ActivityEvent[]
  logActivity: (e: Omit<ActivityEvent, 'id' | 'createdAt'>) => void
  clear: () => void
}

// Keep the feed bounded so localStorage doesn't grow forever.
const MAX_EVENTS = 40

function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const useActivityStore = create<ActivityStore>()(
  persist(
    (set) => ({
      events: [],
      logActivity: (e) =>
        set((state) => ({
          events: [
            { ...e, id: makeId(), createdAt: Date.now() },
            ...state.events,
          ].slice(0, MAX_EVENTS),
        })),
      clear: () => set({ events: [] }),
    }),
    { name: 'culturo-admin-activity' },
  ),
)

/** Convenience helper so pages can log without importing the hook everywhere. */
export const logActivity = (e: Omit<ActivityEvent, 'id' | 'createdAt'>) =>
  useActivityStore.getState().logActivity(e)
