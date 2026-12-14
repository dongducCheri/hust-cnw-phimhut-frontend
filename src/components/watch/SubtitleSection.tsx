import React, { useRef, useState } from 'react'
import { subtitleApi } from '../../api/subtitleApi'
import { SUBTITLE_LANGUAGES, languageName, type SubtitleTrack } from '../../types/subtitle'
import type { UserProfile } from '../../types/auth'
import './SubtitleSection.css'

const MAX_FILE_SIZE = 1024 * 1024 // 1 MB, khớp giới hạn backend

interface SubtitleSectionProps {
  episodeId: number
  hasVideo: boolean
  subtitles: SubtitleTrack[]
  activeSubtitleId: number | null
  currentUser?: UserProfile | null
  onSelect: (subtitleId: number | null) => void
  onUploaded: (track: SubtitleTrack) => void
  onDeleted: (subtitleId: number) => void
}

export const SubtitleSection: React.FC<SubtitleSectionProps> = ({
  episodeId,
  hasVideo,
  subtitles,
  activeSubtitleId,
  currentUser,
  onSelect,
  onUploaded,
  onDeleted,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [language, setLanguage] = useState('vi')
  const [label, setLabel] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null
    setError(null)
    setSuccess(null)
    if (picked && !/\.(srt|vtt)$/i.test(picked.name)) {
      setError('Chỉ chấp nhận file .srt hoặc .vtt')
      setFile(null)
      return
    }
    if (picked && picked.size > MAX_FILE_SIZE) {
      setError('File phụ đề tối đa 1 MB')
      setFile(null)
      return
    }
    setFile(picked)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    const token = localStorage.getItem('token')
    if (!token) {
      setError('Vui lòng đăng nhập để tải phụ đề.')
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      const track = await subtitleApi.upload(
        episodeId,
        { file, language, label: label.trim() || languageName(language) },
        token
      )
      onUploaded(track)
      setSuccess(`Đã tải lên "${track.label}" (${track.cue_count} câu thoại).`)
      setFile(null)
      setLabel('')
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải phụ đề.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (track: SubtitleTrack) => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (!window.confirm(`Xoá phụ đề "${track.label}"?`)) return

    try {
      await subtitleApi.remove(track.id, token)
      onDeleted(track.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xoá phụ đề.')
    }
  }

  return (
    <section className="subtitle-section">
      <h2 className="subtitle-heading">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3" />
        </svg>
        <span>Phụ đề</span>
      </h2>

      {subtitles.length === 0 ? (
        <p className="subtitle-empty">Tập này chưa có phụ đề. Hãy là người đầu tiên đóng góp!</p>
      ) : (
        <ul className="subtitle-list">
          {subtitles.map((track) => {
            const isActive = track.id === activeSubtitleId
            const canDelete =
              Boolean(currentUser) &&
              (track.user_id === currentUser?.id || currentUser?.role === 'admin')

            return (
              <li key={track.id} className={`subtitle-item ${isActive ? 'active' : ''}`}>
                <button
                  type="button"
                  className="subtitle-select-btn"
                  onClick={() => onSelect(isActive ? null : track.id)}
                  title={isActive ? 'Tắt phụ đề này' : 'Bật phụ đề này'}
                >
                  <span className="subtitle-lang-badge">{track.language.toUpperCase()}</span>
                  <span className="subtitle-label">{track.label}</span>
                  <span className="subtitle-meta">
                    {track.cue_count} câu • {track.user_name}
                  </span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    className="subtitle-delete-btn"
                    title="Xoá phụ đề"
                    onClick={() => handleDelete(track)}
                  >
                    ✕
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {currentUser ? (
        <form className="subtitle-form" onSubmit={handleSubmit}>
          <p className="subtitle-form-title">Đóng góp phụ đề cho tập này</p>
          {!hasVideo && (
            <p className="subtitle-hint">Tập này chưa có video, bạn vẫn có thể tải phụ đề trước.</p>
          )}
          <div className="subtitle-form-row">
            <input
              ref={fileInputRef}
              type="file"
              accept=".srt,.vtt"
              onChange={handleFileChange}
              className="subtitle-file-input"
            />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="subtitle-select"
            >
              {SUBTITLE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              maxLength={50}
              value={label}
              placeholder={`Tên hiển thị (mặc định: ${languageName(language)})`}
              onChange={(e) => setLabel(e.target.value)}
              className="subtitle-label-input"
            />
            <button type="submit" disabled={!file || submitting} className="subtitle-submit-btn">
              {submitting ? 'Đang tải...' : 'Tải lên'}
            </button>
          </div>
          <p className="subtitle-hint">Hỗ trợ .srt và .vtt, tối đa 1 MB. Mỗi ngôn ngữ bạn chỉ tải được 1 bản cho mỗi tập.</p>
        </form>
      ) : (
        <p className="subtitle-hint">Đăng nhập để đóng góp phụ đề.</p>
      )}

      {error && <p className="subtitle-error">{error}</p>}
      {success && <p className="subtitle-success">{success}</p>}
    </section>
  )
}
