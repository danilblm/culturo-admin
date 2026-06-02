import api from '@/api/axios'
import type { AdminStats } from '@/types'

export const adminService = {
  getGlobalStats: async (): Promise<AdminStats> => {
    const { data } = await api.get('/admin/stats')
    return data
  },
}
