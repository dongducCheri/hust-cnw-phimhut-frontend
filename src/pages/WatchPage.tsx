import React, { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { movieApi } from '../api/movieApi'
import type { Episode, MovieDetail } from '../types/movie'
import { HlsVideoPlayer } from '../components/watch/HlsVideoPlayer'
import { CommentSection } from '../components/watch/CommentSection'
import { VipModeModal } from '../components/watch/VipModeModal'
import { SubtitleSection } from '../components/watch/SubtitleSection'
import { subtitleApi } from '../api/subtitleApi'
import type { UserProfile } from '../types/auth'
import type { SubtitleTrack } from '../types/subtitle'
import './WatchPage.css'

// Nhớ ngôn ngữ phụ đề người xem chọn để tự bật ở tập/phim sau
const SUBTITLE_LANG_KEY = 'subtitleLang'

interface WatchPageProps {
  currentUser?: UserProfile | null
  onUpdateBalance?: (balance: number) => void
}

export const WatchPage: React.FC<WatchPageProps> = ({ currentUser, onUpdateBalance }) => {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const [movie, setMovie] = useState<MovieDetail | null>(null)
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [isVipModalOpen, setIsVipModalOpen] = useState<boolean>(false)
  const [isVipActive, setIsVipActive] = useState<boolean>(false)
  // Phụ đề gắn với id tập đã tải: đổi tập thì giá trị suy ra tự rỗng cho tới khi tải xong
  const [subtitleState, setSubtitleState] = useState<{
    episodeId: number
    tracks: SubtitleTrack[]
    activeId: number | null
  } | null>(null)

  const currentEpisodeId = currentEpisode?.id
  const subtitlesLoaded = subtitleState !== null && subtitleState.episodeId === currentEpisodeId
  const subtitles = subtitlesLoaded ? subtitleState.tracks : []
  const activeSubtitleId = subtitlesLoaded ? subtitleState.activeId : null

  useEffect(() => {
    if (currentEpisodeId == null) return
    let cancelled = false
    subtitleApi
      .list(currentEpisodeId)
      .then((tracks) => {
        if (cancelled) return
        const preferred = localStorage.getItem(SUBTITLE_LANG_KEY)
        const auto = preferred ? tracks.find((t) => t.language === preferred) : undefined
        setSubtitleState({ episodeId: currentEpisodeId, tracks, activeId: auto ? auto.id : null })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [currentEpisodeId])

  const updateSubtitles = (
    update: (state: { tracks: SubtitleTrack[]; activeId: number | null }) => {
      tracks: SubtitleTrack[]
      activeId: number | null
    }
  ) => {
    if (currentEpisodeId == null) return
    setSubtitleState((prev) => {
      const base =
        prev && prev.episodeId === currentEpisodeId ? prev : { tracks: [], activeId: null }
      return { episodeId: currentEpisodeId, ...update(base) }
    })
  }

  const handleSelectSubtitle = (subtitleId: number | null) => {
    updateSubtitles((s) => ({ ...s, activeId: subtitleId }))
    const track = subtitles.find((t) => t.id === subtitleId)
    if (track) localStorage.setItem(SUBTITLE_LANG_KEY, track.language)
    else localStorage.removeItem(SUBTITLE_LANG_KEY)
  }

  useEffect(() => {
    const movieId = Number(id)
    const purchased = Boolean(
      currentUser?.active_vip_movies?.some((item) => item.movie_id === movieId)
    )
    setIsVipActive(purchased)
  }, [id, currentUser])

  useEffect(() => {
    if (!id) return
    let isMounted = true
    setLoading(true)
    setError(null)
    setIsVipActive(false)
    setIsVipModalOpen(false)

    movieApi
      .getMovieById(id)
      .then((data) => {
        if (!isMounted) return
        setMovie(data)

        const episodes = data.episodes || []
        const epParam = Number(searchParams.get('ep'))
        const defaultEpisode =
          episodes.find((ep) => ep.id === epParam) ||
          episodes.find((ep) => Boolean(ep.video_url)) ||
          episodes[0] ||
          null
        setCurrentEpisode(defaultEpisode)
        setLoading(false)
      })
      .catch(() => {
        if (!isMounted) return
        setError('Không thể tải thông tin phim.')
        setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [id])

  const handleSelectEpisode = (ep: Episode) => {
    setCurrentEpisode(ep)
    setSearchParams({ ep: String(ep.id) })
  }

  if (loading) {
    return (
      <div className="watch-loading">
        <div className="spinner"></div>
        <p>Đang chuẩn bị trình phát phim...</p>
      </div>
    )
  }

  if (error || !movie) {
    return (
      <div className="watch-empty">
        <p>{error || 'Không tìm thấy phim.'}</p>
      </div>
    )
  }

  return (
    <div className="watch-page">
      {/* Khu vực chiếu phim rộng toàn màn hình */}
      <div className="watch-player-stage">
        <HlsVideoPlayer
          videoUrl={currentEpisode?.video_url}
          poster={movie.banner_url || movie.poster_url}
          episodeTitle={currentEpisode?.title}
          subtitles={subtitles}
          activeSubtitleId={activeSubtitleId}
          onSelectSubtitle={handleSelectSubtitle}
        />
      </div>

      <div className="watch-container">
        <div className="watch-vip-bar">
          <button
            type="button"
            className={`watch-vip-btn ${isVipActive ? 'active' : ''}`}
            onClick={() => setIsVipModalOpen(true)}
          >
            {isVipActive ? 'VIP Mode đang hoạt động' : 'Kích hoạt VIP mode'}
          </button>
        </div>

        <div className="watch-info-card">
          <h1 className="watch-movie-title">{movie.title}</h1>
          {currentEpisode && (
            <p className="watch-episode-subtitle">
              Đang xem: Mùa {currentEpisode.season_number} - Tập {currentEpisode.episode_number}: {currentEpisode.title}
            </p>
          )}
          {movie.overview && <p className="watch-movie-overview">{movie.overview}</p>}
        </div>

        {movie.episodes && movie.episodes.length > 0 && (
          <section className="watch-episodes-section">
            <h2 className="watch-section-title">Danh sách tập</h2>
            <div className="watch-episodes-grid">
              {movie.episodes.map((ep) => {
                const isSelected = currentEpisode?.id === ep.id
                const hasVideo = Boolean(ep.video_url)

                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => handleSelectEpisode(ep)}
                    className={`watch-episode-btn ${isSelected ? 'active' : ''}`}
                  >
                    <span className="watch-ep-number">Tập {ep.episode_number}</span>
                    <span className="watch-ep-title">{ep.title}</span>
                    {!hasVideo && <span className="watch-ep-pending">Đang cập nhật</span>}
                  </button>
                )
              })}
            </div>
          </section>
        )}
        {currentEpisode && (
          <SubtitleSection
            episodeId={currentEpisode.id}
            hasVideo={Boolean(currentEpisode.video_url)}
            subtitles={subtitles}
            activeSubtitleId={activeSubtitleId}
            currentUser={currentUser}
            onSelect={handleSelectSubtitle}
            onUploaded={(track) => {
              updateSubtitles((s) => ({ tracks: [...s.tracks, track], activeId: track.id }))
              localStorage.setItem(SUBTITLE_LANG_KEY, track.language)
            }}
            onDeleted={(subtitleId) => {
              updateSubtitles((s) => ({
                tracks: s.tracks.filter((t) => t.id !== subtitleId),
                activeId: s.activeId === subtitleId ? null : s.activeId,
              }))
            }}
          />
        )}
        <CommentSection movieId={movie.id} currentUser={currentUser} />
      </div>

      <VipModeModal
        isOpen={isVipModalOpen}
        movieId={movie.id}
        currentUser={currentUser}
        isVipActive={isVipActive}
        onClose={() => setIsVipModalOpen(false)}
        onActivated={(newBalance) => {
          setIsVipActive(true)
          onUpdateBalance?.(newBalance)
        }}
      />
    </div>
  )
}
