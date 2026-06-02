import api from '@/api/axios'
import type { User } from '@/types'

interface LoginCredentials {
  email: string
  password: string
}

interface LoginResponse {
  message: string
  user: { username?: string | null }
  accessToken: string
}

export const authService = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const { data } = await api.post('/auth/signin', credentials)
    return data
  },

  getMe: async (): Promise<User> => {
    const { data } = await api.get('/users/getme')
    return data
  },

  // The /users/getme endpoint strips `userType` from the response (see backend
  // user.service.ts), so we can't know admin status from the user object alone.
  // We probe the admin-only /admin/stats endpoint: 2xx → admin, 403 → not admin.
  checkAdminAccess: async (): Promise<boolean> => {
    try {
      await api.get('/admin/stats')
      return true
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 403) return false
      // Any other error (network, 5xx, etc.) — assume not admin to be safe
      return false
    }
  },
}
