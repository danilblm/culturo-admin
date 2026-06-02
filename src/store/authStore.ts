import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  setAuth: (user: User, token: string) => void
  logout: () => void
  updateUser: (user: User) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setAuth: (user, token) =>
        set({ user, token, isAuthenticated: true }),

      logout: () =>
        set({ user: null, token: null, isAuthenticated: false }),

      updateUser: (user) => set({ user }),
    }),
    {
      name: 'culturo-admin-auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
      // After a page refresh, Zustand rehydrates `token` + `user` from
      // localStorage but `isAuthenticated` would reset to its initial `false`,
      // causing ProtectedRoute to redirect to /login (apparent "disconnect").
      // Recompute it from the restored token + user so the session survives reloads.
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isAuthenticated = Boolean(state.token && state.user)
        }
      },
    }
  )
)
