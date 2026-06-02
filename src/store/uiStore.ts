import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIStore {
  sidebarCollapsed: boolean
  darkMode: boolean
  toggleSidebar: () => void
  toggleDarkMode: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      darkMode: false,

      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      toggleDarkMode: () =>
        set((state) => ({ darkMode: !state.darkMode })),

      setSidebarCollapsed: (collapsed) =>
        set({ sidebarCollapsed: collapsed }),
    }),
    {
      name: 'culturo-admin-ui',
      // Bump this version whenever the default value of a persisted field
      // changes — `migrate` runs and overrides the old persisted state.
      version: 2,
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as Partial<UIStore>
        if (version < 2) {
          // Force light mode for users who had the old `darkMode: true` default
          return { ...state, darkMode: false } as UIStore
        }
        return state as UIStore
      },
    }
  )
)
