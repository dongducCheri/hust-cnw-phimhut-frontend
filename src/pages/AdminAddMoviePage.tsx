import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '../api/adminApi'
import type { AdminMovie, TmdbMoviePreview, UploadPartResponse } from '../types/admin'
import './AdminAddMoviePage.css'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let idx = 0
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024
    idx += 1
  }
  return `${value.toFixed(1)} ${units[idx]}`
}

function formatDuration(seconds: number): string {
  const total = Math.max(1, Math.ceil(seconds))
  if (total < 60) return `${total} giây`
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return rest ? `${minutes} phút ${rest} giây` : `${minutes} phút`
}

// Tốc độ được tính trên các mẫu trong 5 giây gần nhất để số hiển thị không nhảy liên tục.
const SPEED_WINDOW_MS = 5000

export const AdminAddMoviePage: React.FC = () => {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const sentBytesRef = useRef(0)
  const speedSamplesRef = useRef<{ time: number; bytes: number }[]>([])
  const waitingServerRef = useRef(false)

  const [tmdbInput, setTmdbInput] = useState('')
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const [preview, setPreview] = useState<TmdbMoviePreview | null>(null)
  const [movie, setMovie] = useState<AdminMovie | null>(null)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<number | null>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [transcode, setTranscode] = useState(true)

  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadedBytes, setUploadedBytes] = useState(0)
  const [totalBytes, setTotalBytes] = useState(0)
  const [uploadSpeed, setUploadSpeed] = useState<number | null>(null)
  const [waitingServer, setWaitingServer] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<{
    key: string
    size: number
    transcodeEnqueued: boolean
    warning?: string
  } | null>(null)

  const getToken = () => localStorage.getItem('token') || ''

  const applyLoadedMovie = (loaded: AdminMovie) => {
    setMovie(loaded)
    setSelectedEpisodeId(loaded.episodes[0]?.id ?? null)
    setSelectedFile(null)
    setUploadError(null)
    setUploadSuccess(null)
    setUploadProgress(0)
    setUploadStatus(null)
  }

  const handleSearchTmdb = async (e: React.FormEvent) => {
    e.preventDefault()
    const id = Number(tmdbInput.trim())
    if (!Number.isInteger(id) || id <= 0) {
      setSearchError('Vui lòng nhập TMDb ID hợp lệ (số nguyên dương, ví dụ: 603).')
      return
    }

    const token = getToken()
    setSearching(true)
    setSearchError(null)
    setPreview(null)
    setMovie(null)
    setSelectedEpisodeId(null)
    setUploadSuccess(null)
    setUploadError(null)

    try {
      const data = await adminApi.previewTmdbMovie(id, token)
      setPreview(data)

      if (data.imported_movie_id) {
        const existingMovie = await adminApi.getMovie(data.imported_movie_id, token)
        applyLoadedMovie(existingMovie)
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Không tìm thấy phim trên TMDb.')
    } finally {
      setSearching(false)
    }
  }

  const handleImportMovie = async () => {
    if (!preview) return
    const token = getToken()
    setImporting(true)
    setSearchError(null)

    try {
      const imported = await adminApi.importMovie(preview.tmdb_id, token)
      setPreview((prev) => (prev ? { ...prev, imported_movie_id: imported.id } : prev))
      applyLoadedMovie(imported)
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Không thể lưu phim vào hệ thống.')
    } finally {
      setImporting(false)
    }
  }

  const handleChooseFile = (file: File | null) => {
    setUploadError(null)
    setUploadSuccess(null)
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (!file.name.toLowerCase().endsWith('.mp4')) {
      setUploadError('Chỉ hỗ trợ định dạng file .mp4.')
      return
    }
    setSelectedFile(file)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0] ?? null
    handleChooseFile(file)
  }

  const handleUpload = async () => {
    if (!selectedFile || !selectedEpisodeId) return
    const token = getToken()
    const controller = new AbortController()
    abortRef.current = controller

    const fileSize = selectedFile.size
    const reportSentBytes = (bytes: number) => {
      sentBytesRef.current = bytes
      setUploadedBytes(bytes)
      setUploadProgress(fileSize ? (bytes / fileSize) * 100 : 0)
    }
    const setServerWaiting = (value: boolean) => {
      waitingServerRef.current = value
      setWaitingServer(value)
    }

    setUploading(true)
    setUploadError(null)
    setUploadSuccess(null)
    setTotalBytes(fileSize)
    setUploadSpeed(null)
    setServerWaiting(false)
    reportSentBytes(0)
    setUploadStatus('Đang khởi tạo phiên upload lên R2...')

    // Mỗi giây lấy một mẫu số byte đã gửi để tính tốc độ. Nếu mạng đứng (không có
    // sự kiện progress), tốc độ sẽ giảm dần về 0 thay vì giữ nguyên số cũ.
    speedSamplesRef.current = [{ time: performance.now(), bytes: 0 }]
    const speedTimer = window.setInterval(() => {
      if (waitingServerRef.current) return
      const now = performance.now()
      const samples = speedSamplesRef.current
      samples.push({ time: now, bytes: sentBytesRef.current })
      while (samples.length > 2 && now - samples[0].time > SPEED_WINDOW_MS) samples.shift()
      const oldest = samples[0]
      const seconds = (now - oldest.time) / 1000
      if (seconds >= 1) setUploadSpeed((sentBytesRef.current - oldest.bytes) / seconds)
    }, 1000)

    let activeUploadId: string | null = null

    try {
      const init = await adminApi.initEpisodeUpload(
        selectedEpisodeId,
        selectedFile.name,
        selectedFile.size,
        token,
      )
      activeUploadId = init.upload_id

      const parts: UploadPartResponse[] = []
      for (let partNumber = 1; partNumber <= init.total_parts; partNumber += 1) {
        if (controller.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError')
        }

        const start = (partNumber - 1) * init.part_size
        const end = Math.min(start + init.part_size, selectedFile.size)
        const chunk = selectedFile.slice(start, end)

        // Bỏ các mẫu tốc độ cũ để thời gian chờ server ở phần trước không kéo tốc độ xuống.
        speedSamplesRef.current = [{ time: performance.now(), bytes: start }]
        setServerWaiting(false)
        setUploadStatus(`Đang tải lên phần ${partNumber}/${init.total_parts}...`)
        const uploaded = await adminApi.uploadEpisodePart(
          selectedEpisodeId,
          init.upload_id,
          partNumber,
          chunk,
          token,
          controller.signal,
          (sent) => {
            reportSentBytes(start + Math.min(sent, chunk.size))
            // Trình duyệt đã gửi hết phần này, giờ chờ server chuyển tiếp sang R2.
            if (sent >= chunk.size && !waitingServerRef.current) {
              setServerWaiting(true)
              setUploadStatus(`Đã gửi xong phần ${partNumber}/${init.total_parts}, server đang ghi vào R2...`)
            }
          },
        )
        parts.push(uploaded)
        reportSentBytes(end)
      }

      setServerWaiting(true)
      setUploadStatus('Đang hoàn tất ghép file trên R2...')
      const done = await adminApi.completeEpisodeUpload(
        selectedEpisodeId,
        init.upload_id,
        parts,
        transcode,
        token,
      )

      setUploadSuccess({
        key: done.key,
        size: done.size,
        transcodeEnqueued: done.transcode_enqueued,
        warning: done.transcode_error,
      })
      setUploadStatus(null)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (activeUploadId) {
          await adminApi.abortEpisodeUpload(selectedEpisodeId, activeUploadId, token).catch(() => {})
        }
        setUploadError('Đã hủy quá trình upload.')
      } else {
        setUploadError(err instanceof Error ? err.message : 'Upload thất bại.')
      }
      setUploadStatus(null)
    } finally {
      window.clearInterval(speedTimer)
      setServerWaiting(false)
      setUploading(false)
      abortRef.current = null
    }
  }

  const remainingBytes = Math.max(totalBytes - uploadedBytes, 0)
  let speedText = 'Đang đo tốc độ...'
  if (uploadSpeed !== null) {
    speedText =
      uploadSpeed < 1
        ? 'Tốc độ 0 B/s — chưa gửi thêm được dữ liệu, hãy kiểm tra kết nối mạng'
        : `${formatBytes(Math.round(uploadSpeed))}/s · còn khoảng ${formatDuration(remainingBytes / uploadSpeed)}`
  }

  const handleCancelUpload = () => {
    abortRef.current?.abort()
  }

  return (
    <main className="admin-add-page">
      <div className="admin-add-container">
        <div className="admin-add-header">
          <div>
            <span className="admin-badge">ADMIN STUDIO</span>
            <h1 className="admin-add-title">Thêm phim &amp; Upload Video lên R2</h1>
            <p className="admin-add-subtitle">
              Nhập TMDb ID để lấy metadata tự động, sau đó chọn file <code>.mp4</code> từ máy tính để đẩy lên Cloudflare R2.
            </p>
          </div>
          <button type="button" className="admin-back-btn" onClick={() => navigate('/')}>
            ← Về trang chủ
          </button>
        </div>

        {/* Bước 1: Nhập TMDb ID */}
        <section className="admin-card">
          <div className="admin-step-heading">
            <span className="step-number">1</span>
            <h2>Tìm kiếm phim từ TMDb</h2>
          </div>

          <form className="tmdb-search-form" onSubmit={handleSearchTmdb}>
            <input
              type="text"
              inputMode="numeric"
              className="tmdb-input"
              placeholder="Nhập TMDb ID (ví dụ: 603 cho The Matrix, 550 cho Fight Club...)"
              value={tmdbInput}
              onChange={(e) => setTmdbInput(e.target.value)}
              disabled={searching || uploading}
            />
            <button type="submit" className="admin-primary-btn" disabled={searching || uploading}>
              {searching ? 'Đang tìm...' : 'Lấy thông tin phim'}
            </button>
          </form>

          <div className="tmdb-quick-hints">
            <span>Gợi ý test nhanh:</span>
            {[
              { id: '603', label: 'The Matrix (603)' },
              { id: '550', label: 'Fight Club (550)' },
              { id: '299534', label: 'Avengers: Endgame (299534)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className="hint-chip"
                onClick={() => setTmdbInput(item.id)}
                disabled={searching || uploading}
              >
                {item.label}
              </button>
            ))}
          </div>

          {searchError && <div className="admin-alert error">{searchError}</div>}

          {preview && (
            <div className="tmdb-preview-box">
              <div className="tmdb-poster-wrap">
                {preview.poster_url ? (
                  <img src={preview.poster_url} alt={preview.title} className="tmdb-poster" />
                ) : (
                  <div className="tmdb-poster-placeholder">No Poster</div>
                )}
              </div>

              <div className="tmdb-meta">
                <div className="tmdb-meta-top">
                  <h3>{preview.title}</h3>
                  {movie ? (
                    <span className="status-pill ready">Đã có trong hệ thống (ID #{movie.id})</span>
                  ) : (
                    <span className="status-pill pending">Chưa lưu vào DB</span>
                  )}
                </div>

                <div className="tmdb-submeta">
                  <span>{preview.original_title}</span>
                  {preview.release_date && <span>• {preview.release_date.slice(0, 4)}</span>}
                  {preview.runtime ? <span>• {preview.runtime} phút</span> : null}
                  {preview.vote_average ? <span>• ★ {preview.vote_average.toFixed(1)}</span> : null}
                </div>

                {preview.genres.length > 0 && (
                  <div className="tmdb-genres">
                    {preview.genres.map((genre) => (
                      <span key={genre} className="genre-tag">
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                <p className="tmdb-overview">
                  {preview.overview || 'Chưa có mô tả cho bộ phim này.'}
                </p>

                {!movie && (
                  <div className="tmdb-import-action">
                    <button
                      type="button"
                      className="admin-primary-btn"
                      onClick={handleImportMovie}
                      disabled={importing}
                    >
                      {importing ? 'Đang lưu phim...' : 'Lưu phim & Mở box upload .mp4'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Bước 2: Upload .mp4 lên R2 */}
        {movie && (
          <section className="admin-card">
            <div className="admin-step-heading">
              <span className="step-number">2</span>
              <h2>Upload file .mp4 lên Cloudflare R2</h2>
            </div>

            {movie.episodes.length === 0 ? (
              <div className="admin-alert warning">
                Phim <strong>{movie.title}</strong> chưa có tập (episode) nào trong database nên chưa thể gắn video upload.
              </div>
            ) : (
              <>
                <div className="episode-select-row">
                  <label htmlFor="episode-select">Chọn tập phim cần upload:</label>
                  <select
                    id="episode-select"
                    className="episode-select"
                    value={selectedEpisodeId ?? ''}
                    onChange={(e) => setSelectedEpisodeId(Number(e.target.value))}
                    disabled={uploading}
                  >
                    {movie.episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        Tập {ep.episode_number} (Mùa {ep.season_number}) — {ep.title}
                        {ep.has_video ? ' [Đã có video]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className={`upload-dropzone ${dragOver ? 'drag-over' : ''} ${selectedFile ? 'has-file' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".mp4,video/mp4"
                    className="hidden-file-input"
                    onChange={(e) => handleChooseFile(e.target.files?.[0] ?? null)}
                    disabled={uploading}
                  />

                  <div className="dropzone-icon">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </div>

                  {selectedFile ? (
                    <div className="selected-file-info">
                      <strong>{selectedFile.name}</strong>
                      <span>{formatBytes(selectedFile.size)} • Bấm để đổi file khác</span>
                    </div>
                  ) : (
                    <div className="dropzone-placeholder">
                      <strong>Kéo thả file .mp4 vào đây</strong>
                      <span>hoặc bấm để chọn file từ máy tính</span>
                    </div>
                  )}
                </div>

                <label className="transcode-checkbox">
                  <input
                    type="checkbox"
                    checked={transcode}
                    onChange={(e) => setTranscode(e.target.checked)}
                    disabled={uploading}
                  />
                  <span>Tự động chuyển sang HLS (360p/720p...) sau khi upload xong</span>
                </label>

                {uploading && (
                  <div className="upload-progress-wrap">
                    <div className="upload-progress-header">
                      <span>{uploadStatus || 'Đang upload...'}</span>
                      <span>{Math.floor(uploadProgress)}%</span>
                    </div>
                    <div className="upload-progress-track">
                      <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
                    </div>
                    {totalBytes > 0 && (
                      <div className="upload-progress-meta">
                        <span>
                          {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)}
                        </span>
                        {uploadedBytes < totalBytes && !waitingServer && <span>{speedText}</span>}
                      </div>
                    )}
                  </div>
                )}

                {uploadError && <div className="admin-alert error">{uploadError}</div>}

                {uploadSuccess && (
                  <div className="admin-alert success">
                    <div>
                      <strong>Upload thành công lên R2!</strong>
                      <div className="success-meta">
                        Key: <code>{uploadSuccess.key}</code> ({formatBytes(uploadSuccess.size)})
                      </div>
                      {uploadSuccess.transcodeEnqueued && (
                        <div className="success-meta">Đã đẩy job chuyển đổi HLS vào hàng đợi Sidekiq.</div>
                      )}
                      {uploadSuccess.warning && (
                        <div className="success-warning">{uploadSuccess.warning}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={() => navigate(`/movies/${movie.id}`)}
                    >
                      Xem trang phim
                    </button>
                  </div>
                )}

                <div className="upload-actions">
                  <button
                    type="button"
                    className="admin-primary-btn"
                    onClick={handleUpload}
                    disabled={!selectedFile || !selectedEpisodeId || uploading}
                  >
                    {uploading ? 'Đang tải lên R2...' : 'Bắt đầu upload lên R2'}
                  </button>

                  {uploading && (
                    <button type="button" className="admin-cancel-btn" onClick={handleCancelUpload}>
                      Hủy upload
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
