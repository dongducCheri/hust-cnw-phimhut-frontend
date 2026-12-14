import { apiClient } from './client'
import type {
  AdminMovie,
  CompleteUploadResponse,
  InitUploadResponse,
  TmdbMoviePreview,
  UploadPartResponse,
} from '../types/admin'

const API_BASE_URL = 'http://localhost:3000/api/v1'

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

  async uploadEpisodePart(
    episodeId: number,
    uploadId: string,
    partNumber: number,
    chunk: Blob,
    token: string,
    signal?: AbortSignal,
  ): Promise<UploadPartResponse> {
    const query = new URLSearchParams({
      upload_id: uploadId,
      part_number: String(partNumber),
    })
    const response = await fetch(`${API_BASE_URL}/admin/episodes/${episodeId}/upload/part?${query}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
      },
      body: chunk,
      signal,
    })

    if (!response.ok) {
      let message = `Upload part ${partNumber} thất bại (${response.status})`
      try {
        const errData = await response.json()
        if (errData.error) message = errData.error
      } catch {
        // ignore JSON parse error
      }
      throw new Error(message)
    }

    return response.json()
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
}
