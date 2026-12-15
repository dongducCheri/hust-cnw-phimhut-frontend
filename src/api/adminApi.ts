import { apiClient } from './client'
import type {
  AdminMovie,
  AdminUser,
  AdminUserDetailResponse,
  AdminUserPayload,
  AdminUsersResponse,
  CompleteUploadResponse,
  InitUploadResponse,
  TmdbMoviePreview,
  UploadPartResponse,
} from '../types/admin'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` }
}

export const adminApi = {
  async previewTmdbMovie(tmdbId: number, token: string): Promise<TmdbMoviePreview> {
    return apiClient<TmdbMoviePreview>(`/admin/tmdb_movies/${tmdbId}`, {
      headers: authHeaders(token),
    })
  },

  async importMovie(tmdbId: number, token: string): Promise<AdminMovie> {
    return apiClient<AdminMovie>('/admin/movies/import', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ tmdb_id: tmdbId }),
    })
  },

  async getMovie(movieId: number, token: string): Promise<AdminMovie> {
    return apiClient<AdminMovie>(`/admin/movies/${movieId}`, {
      headers: authHeaders(token),
    })
  },

  async listMovies(token: string): Promise<AdminMovie[]> {
    const res = await apiClient<{ data: AdminMovie[] }>('/admin/movies', {
      headers: authHeaders(token),
    })
    return res.data
  },

  async initEpisodeUpload(
    episodeId: number,
    filename: string,
    size: number,
    token: string,
  ): Promise<InitUploadResponse> {
    return apiClient<InitUploadResponse>(`/admin/episodes/${episodeId}/upload`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ filename, size }),
    })
  },

  // Dùng XMLHttpRequest thay cho fetch vì fetch chưa báo được tiến độ gửi dữ liệu lên server.
  // onProgress nhận số byte của phần này đã được trình duyệt gửi đi.
  uploadEpisodePart(
    episodeId: number,
    uploadId: string,
    partNumber: number,
    chunk: Blob,
    token: string,
    signal?: AbortSignal,
    onProgress?: (sentBytes: number) => void,
  ): Promise<UploadPartResponse> {
    const query = new URLSearchParams({
      upload_id: uploadId,
      part_number: String(partNumber),
    })

    return new Promise<UploadPartResponse>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'))
        return
      }

      const xhr = new XMLHttpRequest()
      xhr.open('PUT', `${API_BASE_URL}/admin/episodes/${episodeId}/upload/part?${query}`)
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      xhr.setRequestHeader('Content-Type', 'application/octet-stream')

      const handleAbortSignal = () => xhr.abort()
      signal?.addEventListener('abort', handleAbortSignal, { once: true })
      const cleanup = () => signal?.removeEventListener('abort', handleAbortSignal)

      xhr.upload.onprogress = (event) => {
        onProgress?.(event.loaded)
      }

      xhr.onload = () => {
        cleanup()
        let data: (UploadPartResponse & { error?: string }) | null
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : null
        } catch {
          data = null
        }

        if (xhr.status >= 200 && xhr.status < 300 && data) {
          resolve(data)
          return
        }
        reject(new Error(data?.error || `Upload part ${partNumber} thất bại (${xhr.status})`))
      }

      xhr.onerror = () => {
        cleanup()
        reject(new Error(`Mất kết nối khi tải lên phần ${partNumber}, vui lòng thử lại.`))
      }

      xhr.onabort = () => {
        cleanup()
        reject(new DOMException('Aborted', 'AbortError'))
      }

      xhr.send(chunk)
    })
  },

  async completeEpisodeUpload(
    episodeId: number,
    uploadId: string,
    parts: UploadPartResponse[],
    transcode: boolean,
    token: string,
  ): Promise<CompleteUploadResponse> {
    return apiClient<CompleteUploadResponse>(`/admin/episodes/${episodeId}/upload/complete`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ upload_id: uploadId, parts, transcode }),
    })
  },

  async abortEpisodeUpload(episodeId: number, uploadId: string, token: string): Promise<void> {
    const query = new URLSearchParams({ upload_id: uploadId })
    await apiClient(`/admin/episodes/${episodeId}/upload?${query}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    })
  },

  async listUsers(
    filters: { q?: string; role?: string; status?: string },
    token: string,
  ): Promise<AdminUsersResponse> {
    const query = new URLSearchParams()
    if (filters.q?.trim()) query.set('q', filters.q.trim())
    if (filters.role && filters.role !== 'all') query.set('role', filters.role)
    if (filters.status && filters.status !== 'all') query.set('status', filters.status)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiClient<AdminUsersResponse>(`/admin/users${suffix}`, {
      headers: authHeaders(token),
    })
  },

  async getUserDetail(userId: number, token: string): Promise<AdminUserDetailResponse> {
    return apiClient<AdminUserDetailResponse>(`/admin/users/${userId}`, {
      headers: authHeaders(token),
    })
  },

  async createUser(
    payload: AdminUserPayload,
    token: string,
  ): Promise<{ message: string; user: AdminUser }> {
    return apiClient<{ message: string; user: AdminUser }>('/admin/users', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  },

  async updateUser(
    userId: number,
    payload: Partial<AdminUserPayload>,
    token: string,
  ): Promise<{ message: string; user: AdminUser }> {
    return apiClient<{ message: string; user: AdminUser }>(`/admin/users/${userId}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    })
  },

  async toggleBanUser(
    userId: number,
    token: string,
  ): Promise<{ message: string; user: AdminUser }> {
    return apiClient<{ message: string; user: AdminUser }>(`/admin/users/${userId}/toggle_ban`, {
      method: 'PATCH',
      headers: authHeaders(token),
    })
  },

  async deleteUser(userId: number, token: string): Promise<{ message: string }> {
    return apiClient<{ message: string }>(`/admin/users/${userId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    })
  },
}
