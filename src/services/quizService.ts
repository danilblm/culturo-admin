import api from '@/api/axios'
import type { Quiz, Difficulty } from '@/types'

interface QuizFilters {
  categoryId?: string
  countryId?: string
  difficulty?: Difficulty
}

interface QuizPayload {
  question: string
  answer: string
  suggestedAnswer?: Record<string, unknown>
  categoryId: string
  countryId?: string
  difficulty?: Difficulty
}

export const quizService = {
  getAll: async (filters: QuizFilters = {}): Promise<Quiz[]> => {
    const params: Record<string, string> = {}
    if (filters.categoryId) params.categoryId = filters.categoryId
    if (filters.countryId) params.countryId = filters.countryId
    if (filters.difficulty) params.difficulty = filters.difficulty
    const { data } = await api.get('/quiz', { params })
    return Array.isArray(data) ? data : []
  },

  getById: async (id: string): Promise<Quiz> => {
    const { data } = await api.get(`/quiz/${id}`)
    return data
  },

  create: async (payload: QuizPayload): Promise<Quiz> => {
    const { data } = await api.post('/quiz/create', payload)
    return data
  },

  update: async (id: string, payload: Partial<QuizPayload>): Promise<Quiz> => {
    const { data } = await api.patch(`/quiz/${id}`, payload)
    return data
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/quiz/${id}`)
  },
}
