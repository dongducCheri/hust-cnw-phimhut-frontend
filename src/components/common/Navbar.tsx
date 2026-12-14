import React, { useEffect, useRef, useState } from 'react'
import type { UserProfile } from '../../types/auth'
import './Navbar.css'

interface NavbarProps {
  onGoHome?: () => void
  currentUser?: UserProfile | null
  searchQuery?: string
  onSearchChange?: (query: string) => void
  onOpenAuth?: (mode: 'login' | 'signup') => void
  onOpenAccount?: () => void
  onOpenAdminAddMovie?: () => void
  isAdminAddMovieActive?: boolean
  onOpenAdminUsers?: () => void
  isAdminUsersActive?: boolean
  onLogout?: () => void
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return (parts[0]?.[0] || 'U').toUpperCase()
}

export const Navbar: React.FC<NavbarProps> = ({
  onGoHome,
  currentUser,
  searchQuery = '',
  onSearchChange,
  onOpenAuth,
  onOpenAccount,
  onOpenAdminAddMovie,
  isAdminAddMovieActive = false,
  onOpenAdminUsers,
  isAdminUsersActive = false,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 0)
    }
  }, [searchOpen])

  return (
    <header className="navbar-container">
      <div className="navbar-inner">
        {/* Left: Logo */}
        <div className="navbar-brand" onClick={onGoHome}>
          <span className="brand-icon">▶</span>
          <span className="brand-name">Phim<span className="brand-highlight">Hut</span></span>
        </div>

        {/* Right: Actions */}
        <div className="navbar-actions">
          {currentUser?.role === 'admin' && (
            <>
              <button
                type="button"
                className={`navbar-admin-btn ${isAdminAddMovieActive ? 'active' : ''}`}
                onClick={onOpenAdminAddMovie}
                title="Thêm phim mới từ TMDb"
              >
                <span>+ Thêm phim</span>
              </button>
              <button
                type="button"
                className={`navbar-admin-btn ${isAdminUsersActive ? 'active' : ''}`}
                onClick={onOpenAdminUsers}
                title="Quản lý tài khoản người dùng"
              >
                <span>Quản lý User</span>
              </button>
            </>
          )}

          {/* Search Box & Icon */}
          <div className="navbar-search-wrap">
            {searchOpen && (
              <div className="navbar-search-box">
                <input
                  ref={searchInputRef}
                  type="text"
                  className="navbar-search-input"
                  placeholder="Tìm tên phim..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      onSearchChange?.('')
                      setSearchOpen(false)
                    }
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="navbar-search-clear"
                    title="Xóa tìm kiếm"
                    onClick={() => {
                      onSearchChange?.('')
                      searchInputRef.current?.focus()
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className={`icon-btn search-btn ${searchOpen ? 'active' : ''}`}
              title="Tìm kiếm phim"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>

          {/* Auth / User Avatar */}
          {currentUser ? (
            <div className="user-profile" ref={menuRef}>
              <button
                type="button"
                className="avatar-circle"
                onClick={() => setMenuOpen((prev) => !prev)}
                title={currentUser.name}
              >
                <span>{getInitials(currentUser.name)}</span>
                <span className="status-dot"></span>
              </button>

              {menuOpen && (
                <div className="user-dropdown">
                  <div className="user-dropdown-header">
                    <div className="user-dropdown-name">{currentUser.name}</div>
                    <div className="user-dropdown-email">{currentUser.email}</div>
                  </div>

                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false)
                      onOpenAccount?.()
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span>Tài khoản</span>
                  </button>

                  <button
                    type="button"
                    className="user-dropdown-item logout"
                    onClick={() => {
                      setMenuOpen(false)
                      onLogout?.()
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="navbar-auth-btns">
              <button
                type="button"
                className="navbar-login-btn"
                onClick={() => onOpenAuth?.('login')}
              >
                Đăng nhập
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
