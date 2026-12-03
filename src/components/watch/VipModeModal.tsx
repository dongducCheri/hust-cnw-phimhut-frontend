import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { movieApi } from '../../api/movieApi'
import type { UserProfile } from '../../types/auth'
import './VipModeModal.css'

interface VipModeModalProps {
  isOpen: boolean
  movieId: number
  currentUser?: UserProfile | null
  isVipActive: boolean
  onClose: () => void
  onActivated: (newBalance: number, expiresAt: string) => void
}

export const VipModeModal: React.FC<VipModeModalProps> = ({
  isOpen,
  movieId,
  currentUser,
  isVipActive,
  onClose,
  onActivated,
}) => {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null)
      setSuccessMsg(null)
      setSubmitting(false)
      return
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSelectPackage = async () => {
    setErrorMsg(null)
    setSuccessMsg(null)

    const token = localStorage.getItem('token')
    if (!currentUser || !token) {
      setErrorMsg('Vui lòng đăng nhập để kích hoạt VIP mode.')
      return
    }

    setSubmitting(true)
    try {
      const res = await movieApi.purchaseVip(movieId, token)
      setSuccessMsg(res.message || 'Kích hoạt VIP Mode thành công!')
      onActivated(res.balance, res.purchase.expires_at)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể kích hoạt VIP mode.'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  const isInsufficientBalance = Boolean(errorMsg && errorMsg.toLowerCase().includes('số dư'))

  return (
    <div className="vip-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="vip-modal-title">
      <div className="vip-modal-container" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="vip-modal-close" onClick={onClose} aria-label="Đóng">
          ×
        </button>

        <p id="vip-modal-title" className="vip-modal-heading">
          Với chế độ VIP mode, bạn sẽ xem phim từ máy chủ với đường truyền không giới hạn (*)
        </p>

        <div className="vip-package-card">
          <h2 className="vip-package-title">Thuê lẻ từng tập phim</h2>
          <hr className="vip-package-divider" />

          <div className="vip-package-price">800 đ</div>

          <ul className="vip-package-features">
            <li>Có giá trị 10 ngày. Sau đó, phim sẽ trở về chế độ bình thường với bạn.</li>
            <li>Phù hợp nếu bạn ít thời gian xem phim</li>
          </ul>

          <div className="vip-package-action">
            <button
              type="button"
              className="vip-select-btn"
              onClick={handleSelectPackage}
              disabled={submitting || isVipActive}
            >
              {submitting ? 'Đang xử lý...' : isVipActive ? 'Đã kích hoạt' : 'Chọn'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="vip-feedback vip-feedback-error">
            <span>{errorMsg}</span>
            {!currentUser && (
              <button type="button" className="vip-feedback-link" onClick={() => navigate('/login')}>
                Đăng nhập ngay
              </button>
            )}
            {isInsufficientBalance && (
              <button type="button" className="vip-feedback-link" onClick={() => navigate('/settings')}>
                Nạp tiền vào ví
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div className="vip-feedback vip-feedback-success">
            <span>{successMsg}</span>
          </div>
        )}

        <div className="vip-modal-footnotes">
          <p>
            Sau khi chọn một gói, tài khoản bạn sẽ bị trừ số tiền tương ứng. Tiền còn lại trong tài khoản bạn vẫn được bảo lưu.
          </p>
          <p>
            (*) Với VIP mode, tuy băng thông máy chủ của web không giới hạn, nhưng tốc độ load thực tế còn phụ thuộc vào đường truyền mạng của bạn.
          </p>
        </div>
      </div>
    </div>
  )
}
