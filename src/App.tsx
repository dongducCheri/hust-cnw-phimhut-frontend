import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Navbar } from './components/common/Navbar'
import { MovieCatalogPage } from './pages/MovieCatalogPage'
import { MovieDetailPage } from './pages/MovieDetailPage'
import { WatchPage } from './pages/WatchPage'
import { AuthPage } from './pages/AuthPage'
import { AccountPage } from './pages/AccountPage'
import { AdminAddMoviePage } from './pages/AdminAddMoviePage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { authApi } from './api/authApi'
import type { UserProfile } from './types/auth'
import './styles/theme.css'

export function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [authChecked, setAuthChecked] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState<string>('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setAuthChecked(true)
      return
    }

    authApi
      .me(token)
      .then((user) => setCurrentUser(user))
      .catch(() => {
        localStorage.removeItem('token')
        setCurrentUser(null)
      })
      .finally(() => setAuthChecked(true))
  }, [])

  // Tự động cuộn lên đầu trang khi đổi URL (cuộn ngay, trang mới đã có hiệu ứng fade-in)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const handleGoHome = () => {
    setSearchQuery('')
    navigate('/')
  }

  const handleAuthSuccess = (user: UserProfile) => {
    setCurrentUser(user)
    navigate('/')
  }

  const handleLogout = async () => {
    const token = localStorage.getItem('token')
    if (token) {
      await authApi.logout(token).catch(() => {})
      localStorage.removeItem('token')
    }
    setCurrentUser(null)
    navigate('/')
  }

  return (
    <div className="app-layout">
      {/* 1. Header Navigation Bar */}
      <Navbar
        onGoHome={handleGoHome}
        currentUser={currentUser}
        searchQuery={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value)
          if (location.pathname !== '/') {
            navigate('/')
          }
        }}
        onOpenAuth={(mode) => navigate(mode === 'signup' ? '/signup' : '/login')}
        onOpenAccount={() => navigate('/settings')}
        onOpenAdminAddMovie={() => navigate('/admin/movies/new')}
        isAdminAddMovieActive={location.pathname === '/admin/movies/new'}
        onOpenAdminUsers={() => navigate('/admin/users')}
        isAdminUsersActive={location.pathname === '/admin/users'}
        onLogout={handleLogout}
      />

      {/* 2. Page Content: Định tuyến bằng URL thật (key theo pathname để chạy fade-in mỗi lần đổi trang) */}
      <div key={location.pathname} className="page-transition">
      <Routes>
        <Route
          path="/"
          element={
            <MovieCatalogPage
              searchQuery={searchQuery}
              onSelectMovie={(id) => navigate(`/movies/${id}`)}
            />
          }
        />
        <Route path="/movies/:id" element={<MovieDetailPage />} />
        <Route
          path="/watch/:id"
          element={
            <WatchPage
              currentUser={currentUser}
              onUpdateBalance={(balance) => {
                setCurrentUser((prev) => (prev ? { ...prev, balance } : prev))
                const token = localStorage.getItem('token')
                if (token) {
                  authApi.me(token).then((user) => setCurrentUser(user)).catch(() => {})
                }
              }}
            />
          }
        />
        <Route
          path="/login"
          element={<AuthPage initialMode="login" onSuccess={handleAuthSuccess} />}
        />
        <Route
          path="/signup"
          element={<AuthPage initialMode="signup" onSuccess={handleAuthSuccess} />}
        />
        <Route
          path="/settings"
          element={
            !authChecked ? null : currentUser ? (
              <AccountPage user={currentUser} onUserRefresh={setCurrentUser} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/admin/movies/new"
          element={
            !authChecked ? null : currentUser?.role === 'admin' ? (
              <AdminAddMoviePage />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/admin/users"
          element={
            !authChecked ? null : currentUser?.role === 'admin' ? (
              <AdminUsersPage currentUserId={currentUser.id} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
    </div>
  )
}

export default App
