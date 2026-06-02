import api from '@/api/axios'
import type { Category } from '@/types'

export const categoryService = {
  getAll: async (): Promise<Category[]> => {
    const { data } = await api.get('/category')
    return data
  },

  create: async (formData: FormData): Promise<Category> => {
    const { data } = await api.post('/category/create', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  update: async (id: string, formData: FormData): Promise<Category> => {
    const { data } = await api.patch(`/category/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/category/${id}`)
  },
}
