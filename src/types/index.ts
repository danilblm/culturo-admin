export type UserType = 'admin' | 'user'
export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface User {
  id: string
  username?: string | null
  email: string
  dateOfBirth?: string | null
  isActivate?: boolean
  notification?: boolean
  color?: string | null
  userType?: UserType
  createdAt: string
  updatedAt?: string
  userLevel?: UserLevel | null
  rankOnline?: UserRankOnline[]
}

export interface UserLevel {
  id: string
  userId: string
  xp: number
  level: number
  isBattleUnlocked: boolean
}

export interface UserRankOnline {
  id: string
  userId: string
  rankId: string
  points: number
  rank?: Rank
}

export interface Category {
  id: string
  incid?: number
  name: string
  icon?: string | null
}

export interface Country {
  id: string
  name: string
  flagIcon?: string | null
  continentId?: string | null
  continent?: Continent | null
  createdAt: string
}

export interface Continent {
  id: string
  name: string
  countries?: Country[]
}

export interface Quiz {
  id: string
  question: string
  answer: string
  suggestedAnswer?: Record<string, unknown> | null
  categoryId: string
  countryId?: string | null
  difficulty?: Difficulty
  category?: Category | null
  country?: Country | null
}

export interface Rank {
  id: string
  name: string
  minScore: number
  maxScore: number
  createdAt?: string
}

export interface AdminStats {
  overview: {
    totalUsers: number
    activeUsersToday: number
    totalQuizzes: number
    totalGamesPlayed: number
    totalSoloGames: number
    totalBattles: number
    totalCategories: number
  }
  content: {
    topCategories: Array<{ name: string; quizzes: number; gamesPlayed: number }>
  }
}

export interface PaginatedUsersResponse {
  data: User[]
  total: number
  skip: number
  take: number
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
}

export interface ApiError {
  message: string
  statusCode?: number
}
