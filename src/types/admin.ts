export interface TmdbMoviePreview {
  tmdb_id: number
  title: string
  original_title: string
  overview: string
  release_date: string | null
  runtime: number | null
  vote_average: number | null
  genres: string[]
  poster_url: string | null
  imported_movie_id: number | null
}

export interface AdminEpisode {
  id: number
  movie_id: number
  season_number: number
  episode_number: number
  title: string
  has_video: boolean
  stream_url: string | null
}

export interface AdminMovie {
  id: number
  tmdb_id: number | null
  title: string
  original_title: string | null
  release_year: number | null
  poster_url: string | null
  overview: string | null
  duration: number | null
  episodes: AdminEpisode[]
}

export interface InitUploadResponse {
  upload_id: string
  key: string
  part_size: number
  total_parts: number
}

export interface UploadPartResponse {
  part_number: number
  etag: string
}

export interface CompleteUploadResponse {
  key: string
  size: number
  transcode_enqueued: boolean
  transcode_error?: string
}

export interface AdminUser {
  id: number
  name: string
  email: string
  role: 'user' | 'admin'
  balance: number
  is_locked: boolean
  total_spent: number
  purchases_count: number
  active_vip_count: number
  created_at: string
  updated_at: string
}

export interface TopSpender {
  id: number
  name: string
  email: string
  total_spent: number
  purchases_count: number
}

export interface RevenueByDay {
  date: string
  revenue: number
  purchases_count: number
}

export interface AdminUsersSummary {
  total_users: number
  active_users: number
  banned_users: number
  total_revenue: number
  total_balance: number
  active_vip_subscriptions: number
  top_spenders: TopSpender[]
  revenue_by_day: RevenueByDay[]
}

export interface AdminUsersResponse {
  summary: AdminUsersSummary
  users: AdminUser[]
}

export interface AdminUserPurchase {
  id: number
  movie_id: number
  movie_title: string | null
  price: number
  purchased_at: string
  expires_at: string
  active: boolean
}

export interface AdminUserDetailResponse {
  user: AdminUser
  purchases: AdminUserPurchase[]
}

export interface AdminUserPayload {
  name: string
  email: string
  password?: string
  role: 'user' | 'admin'
  balance: number
  is_locked: boolean
}
