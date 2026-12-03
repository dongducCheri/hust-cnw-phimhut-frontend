import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../api/authApi'
import type { UserProfile } from '../types/auth'
import './AccountPage.css'

interface AccountPageProps {
  user: UserProfile
  onUserRefresh?: (user: UserProfile) => void
}

export const AccountPage: React.FC<AccountPageProps> = ({ user, onUserRefresh }) => {
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token || !onUserRefresh) return

    authApi
      .me(token)
      .then((freshUser) => onUserRefresh(freshUser))
      .catch(() => {})
  }, [onUserRefresh])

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
