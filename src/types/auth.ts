export interface ActiveVipMovie {
  movie_id: number
  title: string
  purchased_at: string
  expires_at: string
}

export interface UserProfile {
  id: number
  email: string
  name: string
  role: string
  balance: number
  is_locked?: boolean
  active_vip_movies?: ActiveVipMovie[]
}

export interface AuthResponse {
  api_token: string
  user: UserProfile
}
