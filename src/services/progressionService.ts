import api from '@/api/axios'
import type { Rank } from '@/types'

interface RankPayload {
  name: string
  minScore: number
  maxScore: number
}

interface LeaderboardEntry {
  userId: string
  username: string | null
  color: string | null
  level?: number
  xp?: number
  points?: number
  rank?: Rank
}

export interface LeaderboardResponse {
  topByXP: LeaderboardEntry[]
  topByRank: LeaderboardEntry[]
}

export const progressionService = {
  getRanks: async (): Promise<Rank[]> => {
    const { data } = await api.get('/progression/ranks')
    return data
  },

  createRank: async (payload: RankPayload): Promise<Rank> => {
    const { data } = await api.post('/progression/ranks', payload)
    return data
  },

  updateRank: async (id: string, payload: Partial<RankPayload>): Promise<Rank> => {
    const { data } = await api.patch(`/progression/ranks/${id}`, payload)
    return data
  },

  deleteRank: async (id: string): Promise<{ message: string }> => {
    const { data } = await api.delete(`/progression/ranks/${id}`)
    return data
  },

  getLeaderboard: async (): Promise<LeaderboardResponse> => {
    const { data } = await api.get('/progression/leaderboard')
    return data
  },
}
