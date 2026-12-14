import { apiClient } from './client'
import type { SubtitleTrack } from '../types/subtitle'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

async function readError(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (data.error) return data.error
    if (Array.isArray(data.errors) && data.errors.length > 0) return data.errors.join(', ')
  } catch {
    // ignore JSON parse error
  }
  return `Lỗi ${response.status}`
}

export const subtitleApi = {
  async list(episodeId: number): Promise<SubtitleTrack[]> {
    const res = await apiClient<{ data: SubtitleTrack[] }>(`/episodes/${episodeId}/subtitles`)
    return res.data || []
  },

  // Nội dung WebVTT (text thuần, không phải JSON nên không dùng apiClient)
  async getContent(subtitleId: number): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/subtitles/${subtitleId}.vtt`)
    if (!response.ok) throw new Error(await readError(response))
    return response.text()
  },

  // Upload multipart: không tự set Content-Type để trình duyệt thêm boundary
  async upload(
    episodeId: number,
    payload: { file: File; language: string; label: string },
    token: string
  ): Promise<SubtitleTrack> {
    const form = new FormData()
    form.append('file', payload.file)
    form.append('language', payload.language)
    form.append('label', payload.label)

    const response = await fetch(`${API_BASE_URL}/episodes/${episodeId}/subtitles`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    })
    if (!response.ok) throw new Error(await readError(response))
    const res = (await response.json()) as { data: SubtitleTrack }
    return res.data
  },

  async remove(subtitleId: number, token: string): Promise<void> {
    await apiClient(`/subtitles/${subtitleId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
  },
}
