import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../api/authApi'
import type { UserProfile } from '../types/auth'
import './AccountPage.css'

const PRESET_AMOUNTS = [10000, 50000, 100000, 500000]

interface AccountPageProps {
  user: UserProfile
  onUserRefresh?: (user: UserProfile) => void
}

export const AccountPage: React.FC<AccountPageProps> = ({ user, onUserRefresh }) => {
  const [depositAmount, setDepositAmount] = useState<string>('50000')
  const [depositing, setDepositing] = useState(false)
  const [toastAlert, setToastAlert] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    if (!toastAlert) return
    const timer = setTimeout(() => setToastAlert(null), 3000)
    return () => clearTimeout(timer)
  }, [toastAlert])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token || !onUserRefresh) return

    authApi
      .me(token)
      .then((freshUser) => onUserRefresh(freshUser))
      .catch(() => {})
  }, [onUserRefresh])

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    const amount = Number(depositAmount)

    if (!token) {
      setToastAlert({ type: 'err', text: 'Vui lòng đăng nhập lại để nạp tiền.' })
      return
    }
    if (!Number.isInteger(amount) || amount <= 0) {
      setToastAlert({ type: 'err', text: 'Vui lòng nhập số tiền nguyên dương hợp lệ.' })
      return
    }

    setDepositing(true)
    setToastAlert(null)
    try {
      const res = await authApi.deposit(amount, token)
      setToastAlert({ type: 'ok', text: res.message })
      onUserRefresh?.({ ...user, balance: res.balance })
    } catch (err) {
      setToastAlert({
        type: 'err',
        text: err instanceof Error ? err.message : 'Nạp tiền thất bại.',
      })
    } finally {
      setDepositing(false)
    }
  }

  const vipMovies = user.active_vip_movies || []

  return (
    <div className="account-page">
      <div className="account-container">
        <div className="account-header">
          <h1 className="account-title">Tài khoản</h1>
        </div>

        <div className="account-table">
          <div className="account-row">
            <span className="account-row-label">Tên</span>
            <span className="account-row-value">{user.name}</span>
          </div>

          <div className="account-row">
            <span className="account-row-label">Email</span>
            <span className="account-row-value">{user.email}</span>
          </div>

          <div className="account-row">
            <span className="account-row-label">Mật khẩu</span>
            <span className="account-row-value">••••••••</span>
          </div>

          <div className="account-row">
            <span className="account-row-label">Số dư</span>
            <span className="account-row-value account-balance">
              {user.balance.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>

        <section className="account-deposit-card">
          <h2 className="account-vip-heading">Nạp tiền vào tài khoản</h2>
          <p className="account-deposit-desc">
            Chọn nhanh mệnh giá hoặc nhập số tiền muốn nạp để sử dụng kích hoạt VIP Mode (800 đ / 10 ngày / phim).
          </p>

          <div className="account-deposit-presets">
            {PRESET_AMOUNTS.map((amount) => (
              <button
                key={amount}
                type="button"
                className={`account-preset-btn ${Number(depositAmount) === amount ? 'active' : ''}`}
                onClick={() => setDepositAmount(String(amount))}
              >
                {amount.toLocaleString('vi-VN')} đ
              </button>
            ))}
          </div>

          <form className="account-deposit-form" onSubmit={handleDeposit}>
            <input
              type="number"
              min={1}
              step={1}
              className="account-deposit-input"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="Nhập số tiền (VNĐ)"
              disabled={depositing}
            />
            <button type="submit" className="account-deposit-submit" disabled={depositing}>
              {depositing ? 'Đang nạp...' : 'Nạp tiền'}
            </button>
          </form>
        </section>

        {toastAlert && (
          <div className={`account-toast-alert ${toastAlert.type}`} role="alert">
            <span>{toastAlert.text}</span>
          </div>
        )}

        <section className="account-vip-list">
          <h2 className="account-vip-heading">Các phim đã kích hoạt VIP Mode:</h2>

          {vipMovies.length === 0 ? (
            <p className="account-vip-empty">Chưa có phim nào được kích hoạt VIP Mode.</p>
          ) : (
            <ul className="account-vip-items">
              {vipMovies.map((item) => (
                <li key={`${item.movie_id}-${item.purchased_at}`} className="account-vip-item">
                  <Link to={`/watch/${item.movie_id}`} className="account-vip-item-link">
                    {item.title}
                  </Link>
                  <span className="account-vip-item-date"> - {item.purchased_at}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="account-vip-note">
            Chú ý: chế độ VIP Mode có thời gian hiệu lực 10 ngày đối với phim. Còn số dư trong tài khoản bạn thì không có thời hạn sử dụng.
          </p>
        </section>
      </div>
    </div>
  )
}
