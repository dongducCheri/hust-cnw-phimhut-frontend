export interface SubtitleTrack {
  id: number
  episode_id: number
  user_id: number
  user_name: string
  language: string
  label: string
  cue_count: number
  created_at: string
}

export interface SubtitleCue {
  start: number
  end: number
  text: string
}

export const SUBTITLE_LANGUAGES: { code: string; name: string }[] = [
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'en', name: 'Tiếng Anh' },
  { code: 'ja', name: 'Tiếng Nhật' },
  { code: 'ko', name: 'Tiếng Hàn' },
  { code: 'zh', name: 'Tiếng Trung' },
  { code: 'fr', name: 'Tiếng Pháp' },
  { code: 'th', name: 'Tiếng Thái' },
]

export function languageName(code: string): string {
  return SUBTITLE_LANGUAGES.find((l) => l.code === code)?.name || code.toUpperCase()
}
