import React, { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../api/adminApi'
import type {
  AdminUser,
  AdminUserDetailResponse,
  AdminUserPayload,
  AdminUsersSummary,
} from '../types/admin'
import './AdminUsersPage.css'

interface AdminUsersPageProps {
  currentUserId: number
}

const EMPTY_FORM: AdminUserPayload = {
  name: '',
  email: '',
  password: '',
  role: 'user',
  balance: 0,
  is_locked: false,
}

export const AdminUsersPage: React.FC<AdminUsersPageProps> = ({ currentUserId }) => {
  const [summary, setSummary] = useState<AdminUsersSummary | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [formData, setFormData] = useState<AdminUserPayload>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [detailModal, setDetailModal] = useState<AdminUserDetailResponse | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const loadUsers = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) return

    setLoading(true)
    setError(null)
    try {
      const data = await adminApi.listUsers(
        { q: search, role: roleFilter, status: statusFilter },
        token,
      )
      setSummary(data.summary)
      setUsers(data.users)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách người dùng.')
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, statusFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers()
    }, 200)
    return () => clearTimeout(timer)
  }, [loadUsers])

  const openCreateModal = () => {
    setEditingUser(null)
    setFormData(EMPTY_FORM)
    setFormError(null)
    setFormModalOpen(true)
  }

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      balance: user.balance,
      is_locked: user.is_locked,
    })
    setFormError(null)
    setFormModalOpen(true)
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) return

    setSubmitting(true)
    setFormError(null)
    try {
      if (editingUser) {
        const payload: Partial<AdminUserPayload> = {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          balance: Number(formData.balance),
          is_locked: formData.is_locked,
        }
        if (formData.password?.trim()) {
          payload.password = formData.password
        }
        const res = await adminApi.updateUser(editingUser.id, payload, token)
        setNotice(res.message)
      } else {
        const res = await adminApi.createUser(
          {
            ...formData,
            balance: Number(formData.balance),
          },
          token,
        )
        setNotice(res.message)
      }
      setFormModalOpen(false)
      await loadUsers()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Lưu tài khoản thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleBan = async (user: AdminUser) => {
    const token = localStorage.getItem('token')
    if (!token) return

    const actionText = user.is_locked ? 'mở khóa' : 'khóa (ban)'
    if (!window.confirm(`Bạn có chắc muốn ${actionText} tài khoản ${user.email}?`)) return

    try {
      const res = await adminApi.toggleBanUser(user.id, token)
      setNotice(res.message)
      await loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại.')
    }
  }

  const handleDelete = async (user: AdminUser) => {
    const token = localStorage.getItem('token')
    if (!token) return

    if (!window.confirm(`Xóa vĩnh viễn tài khoản ${user.email}? Hành động này không thể hoàn tác.`)) {
      return
    }

    try {
      const res = await adminApi.deleteUser(user.id, token)
      setNotice(res.message)
      await loadUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xóa tài khoản thất bại.')
    }
  }

  const handleOpenDetail = async (userId: number) => {
    const token = localStorage.getItem('token')
    if (!token) return

    setDetailLoading(true)
    try {
      const data = await adminApi.getUserDetail(userId, token)
      setDetailModal(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải chi tiết tài khoản.')
    } finally {
      setDetailLoading(false)
    }
  }

  const maxDailyRevenue = Math.max(
    1,
    ...(summary?.revenue_by_day.map((d) => d.revenue) || [0]),
  )
  const maxTopSpender = Math.max(
    1,
    ...(summary?.top_spenders.map((s) => s.total_spent) || [0]),
  )

  return (
    <div className="admin-users-page">
      <div className="admin-users-container">
        <div className="admin-users-header">
          <div>
            <h1 className="admin-users-title">Quản lý tài khoản & Doanh thu</h1>
            <p className="admin-users-subtitle">
              Theo dõi chi tiêu VIP, thống kê doanh thu và thêm, sửa, xóa hoặc khóa tài khoản người dùng.
            </p>
          </div>
          <button type="button" className="admin-btn-primary" onClick={openCreateModal}>
            + Thêm tài khoản
          </button>
        </div>

        {notice && <div className="admin-banner ok">{notice}</div>}
        {error && <div className="admin-banner err">{error}</div>}

        {/* KPI Cards */}
        {summary && (
          <section className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Tổng tài khoản</span>
              <strong className="admin-kpi-value">{summary.total_users}</strong>
              <span className="admin-kpi-sub">
                {summary.active_users} hoạt động · {summary.banned_users} bị khóa
              </span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Tổng doanh thu VIP</span>
              <strong className="admin-kpi-value highlight">
                {summary.total_revenue.toLocaleString('vi-VN')} đ
              </strong>
              <span className="admin-kpi-sub">
                {summary.active_vip_subscriptions} gói VIP đang hiệu lực
              </span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Tổng số dư ví User</span>
              <strong className="admin-kpi-value">
                {summary.total_balance.toLocaleString('vi-VN')} đ
              </strong>
              <span className="admin-kpi-sub">Số dư khả dụng toàn hệ thống</span>
            </div>

            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Tài khoản bị khóa (Ban)</span>
              <strong className="admin-kpi-value danger">{summary.banned_users}</strong>
              <span className="admin-kpi-sub">Bị chặn đăng nhập & API</span>
            </div>
          </section>
        )}

        {/* Charts */}
        {summary && (
          <section className="admin-charts-grid">
            <div className="admin-chart-card">
              <h2>Doanh thu VIP 7 ngày gần nhất</h2>
              {summary.revenue_by_day.length === 0 ? (
                <p className="admin-empty-chart">Chưa có giao dịch mua VIP trong 7 ngày qua.</p>
              ) : (
                <div className="admin-bar-chart">
                  {summary.revenue_by_day.map((item) => {
                    const heightPct = Math.max(8, Math.round((item.revenue / maxDailyRevenue) * 100))
                    return (
                      <div key={item.date} className="admin-bar-col">
                        <span className="admin-bar-value">
                          {item.revenue.toLocaleString('vi-VN')}đ
                        </span>
                        <div className="admin-bar-track">
                          <div className="admin-bar-fill" style={{ height: `${heightPct}%` }} />
                        </div>
                        <span className="admin-bar-label">{item.date.slice(5)}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="admin-chart-card">
              <h2>Top người dùng chi tiêu nhiều nhất</h2>
              {summary.top_spenders.length === 0 ? (
                <p className="admin-empty-chart">Chưa có dữ liệu chi tiêu VIP.</p>
              ) : (
                <div className="admin-hbar-list">
                  {summary.top_spenders.map((spender) => {
                    const widthPct = Math.max(6, Math.round((spender.total_spent / maxTopSpender) * 100))
                    return (
                      <div key={spender.id} className="admin-hbar-item">
                        <div className="admin-hbar-meta">
                          <span className="admin-hbar-name" title={spender.email}>
                            {spender.name}
                          </span>
                          <span className="admin-hbar-amount">
                            {spender.total_spent.toLocaleString('vi-VN')} đ ({spender.purchases_count} lượt)
                          </span>
                        </div>
                        <div className="admin-hbar-track">
                          <div className="admin-hbar-fill" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <section className="admin-filter-bar">
          <input
            type="text"
            className="admin-search-input"
            placeholder="Tìm theo tên hoặc email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="admin-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">Tất cả quyền</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>

          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="banned">Đã khóa (Ban)</option>
          </select>
        </section>

        {/* Users Table */}
        <section className="admin-table-wrap">
          {loading ? (
            <div className="admin-table-empty">Đang tải danh sách tài khoản...</div>
          ) : users.length === 0 ? (
            <div className="admin-table-empty">Không tìm thấy tài khoản nào phù hợp.</div>
          ) : (
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Người dùng</th>
                  <th>Quyền</th>
                  <th>Số dư ví</th>
                  <th>Đã chi (VIP)</th>
                  <th>Lượt mua</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUserId
                  return (
                    <tr key={u.id} className={u.is_locked ? 'row-banned' : ''}>
                      <td>#{u.id}</td>
                      <td>
                        <div className="user-cell-name">{u.name}</div>
                        <div className="user-cell-email">{u.email}</div>
                      </td>
                      <td>
                        <span className={`badge role-${u.role}`}>
                          {u.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td className="num-cell">{u.balance.toLocaleString('vi-VN')} đ</td>
                      <td className="num-cell spent">{u.total_spent.toLocaleString('vi-VN')} đ</td>
                      <td>
                        {u.purchases_count} lượt
                        {u.active_vip_count > 0 && (
                          <span className="vip-active-tag"> ({u.active_vip_count} VIP)</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${u.is_locked ? 'status-banned' : 'status-active'}`}>
                          {u.is_locked ? 'Đã khóa' : 'Hoạt động'}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          <button
                            type="button"
                            className="act-btn ghost"
                            onClick={() => handleOpenDetail(u.id)}
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            className="act-btn ghost"
                            onClick={() => openEditModal(u)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className={`act-btn ${u.is_locked ? 'ok' : 'warn'}`}
                            disabled={isSelf}
                            title={isSelf ? 'Không thể khóa chính mình' : ''}
                            onClick={() => handleToggleBan(u)}
                          >
                            {u.is_locked ? 'Mở khóa' : 'Ban'}
                          </button>
                          <button
                            type="button"
                            className="act-btn err"
                            disabled={isSelf}
                            title={isSelf ? 'Không thể xóa chính mình' : ''}
                            onClick={() => handleDelete(u)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Modal Thêm / Sửa User */}
      {formModalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setFormModalOpen(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingUser ? `Sửa tài khoản #${editingUser.id}` : 'Thêm tài khoản mới'}</h2>
            <form onSubmit={handleFormSubmit} className="admin-modal-form">
              <label>
                Tên hiển thị
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </label>

              <label>
                {editingUser ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'}
                <input
                  type="password"
                  required={!editingUser}
                  value={formData.password || ''}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </label>

              <div className="admin-modal-row">
                <label>
                  Quyền
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value as 'user' | 'admin' })
                    }
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>

                <label>
                  Số dư ví (VNĐ)
                  <input
                    type="number"
                    min={0}
                    required
                    value={formData.balance}
                    onChange={(e) => setFormData({ ...formData, balance: Number(e.target.value) })}
                  />
                </label>
              </div>

              <label className="admin-checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.is_locked}
                  onChange={(e) => setFormData({ ...formData, is_locked: e.target.checked })}
                />
                Khóa tài khoản (Ban)
              </label>

              {formError && <div className="admin-banner err">{formError}</div>}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="act-btn ghost"
                  onClick={() => setFormModalOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="admin-btn-primary" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : editingUser ? 'Cập nhật' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chi tiết User & Lịch sử mua VIP */}
      {(detailModal || detailLoading) && (
        <div className="admin-modal-backdrop" onClick={() => setDetailModal(null)}>
          <div className="admin-modal wide" onClick={(e) => e.stopPropagation()}>
            {detailLoading ? (
              <p>Đang tải chi tiết...</p>
            ) : (
              detailModal && (
                <>
                  <h2>Chi tiết chi tiêu: {detailModal.user.name}</h2>
                  <p className="detail-sub">
                    Email: {detailModal.user.email} · Số dư:{' '}
                    <strong>{detailModal.user.balance.toLocaleString('vi-VN')} đ</strong> · Tổng đã chi:{' '}
                    <strong>{detailModal.user.total_spent.toLocaleString('vi-VN')} đ</strong>
                  </p>

                  {detailModal.purchases.length === 0 ? (
                    <p className="admin-empty-chart">Người dùng này chưa mua phim VIP nào.</p>
                  ) : (
                    <table className="admin-detail-table">
                      <thead>
                        <tr>
                          <th>Phim</th>
                          <th>Số tiền</th>
                          <th>Thời gian mua</th>
                          <th>Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailModal.purchases.map((p) => (
                          <tr key={p.id}>
                            <td>{p.movie_title || `Phim #${p.movie_id}`}</td>
                            <td>{p.price.toLocaleString('vi-VN')} đ</td>
                            <td>{new Date(p.purchased_at).toLocaleString('vi-VN')}</td>
                            <td>
                              <span className={`badge ${p.active ? 'status-active' : 'role-user'}`}>
                                {p.active ? 'VIP còn hạn' : 'Hết hạn'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  <div className="admin-modal-actions">
                    <button
                      type="button"
                      className="admin-btn-primary"
                      onClick={() => setDetailModal(null)}
                    >
                      Đóng
                    </button>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}
