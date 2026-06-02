import api from '@/api/axios'
import type { User, PaginatedUsersResponse, UserType } from '@/types'

interface UpdateMeDto {
  username?: string
  email?: string
  dateOfBirth?: string
}

export const userService = {
  getAll: async (skip = 0, take = 10): Promise<PaginatedUsersResponse> => {
    const { data } = await api.get('/users/admin/all', { params: { skip, take } })
    return data
  },

  getById: async (id: string): Promise<User> => {
    const { data } = await api.get(`/users/profile/${id}`)
    return data
  },

  updateRole: async (id: string, userType: UserType): Promise<{ message: string; userType: UserType }> => {
    const { data } = await api.patch(`/users/admin/user-type/${id}`, { userType })
    return data
  },

  getAdminStats: async (): Promise<{ totalUsers: number; activeToday: number; newThisWeek: number }> => {
    const { data } = await api.get('/users/admin/stats')
    return data
  },

  // Update current user's own profile (username, dateOfBirth — email needs OTP via /updateemail)
  updateMe: async (dto: UpdateMeDto): Promise<{ message: string; user: User }> => {
    const { data } = await api.patch('/users/updateme', dto)
    return data
  },
}
