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
