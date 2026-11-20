import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAvatar, userInitials } from '../auth/avatar'
import { useAuth } from '../auth/AuthContext'

export function Header() {
  const { user, loading, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const dialogRef = useRef<HTMLElement>(null)
  const { avatar } = useAvatar(user?.id)
  const navigate = useNavigate()

  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      setMenuOpen(false)
      navigate('/', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="CampusEvents — на главную">
        <span>Campus/</span>
        <span>Events</span>
      </Link>
      <nav className="site-nav" aria-label="Основная навигация">
        <NavLink to="/events">Афиша</NavLink>
        <NavLink to="/calendar">Календарь</NavLink>
        <Link to={user || loading ? '/my-events' : '/login?returnTo=/my-events'} title={user ? undefined : 'Войдите, чтобы увидеть свои события'}>Мои события</Link>
      </nav>
      {user ? (
        <>
          <button className="profile-trigger" type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen} aria-label={`Открыть профиль: ${user.displayName}`}>
            {avatar ? <img src={avatar} alt="" /> : <span>{userInitials(user.displayName)}</span>}
          </button>
          {menuOpen && (
            <div className="profile-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMenuOpen(false) }}>
              <section className="profile-modal__dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="profile-menu-title">
                <div className="profile-modal__header">
                  <div className="profile-modal__avatar">{avatar ? <img src={avatar} alt="" /> : userInitials(user.displayName)}</div>
                  <div><strong id="profile-menu-title">{user.displayName}</strong><span>{user.email}</span></div>
                  <button type="button" onClick={() => setMenuOpen(false)} aria-label="Закрыть меню профиля">×</button>
                </div>
                <nav className="profile-modal__nav" aria-label="Меню профиля">
                  <Link to="/profile" onClick={() => setMenuOpen(false)}><span>Мой профиль</span><span>↗</span></Link>
                  <Link to="/settings" onClick={() => setMenuOpen(false)}><span>Настройки</span><span>↗</span></Link>
                  {user.role === 'ADMIN' && <Link to="/admin" onClick={() => setMenuOpen(false)}><span>Админ-панель</span><span>↗</span></Link>}
                  <button type="button" onClick={handleLogout} disabled={loggingOut}><span>{loggingOut ? 'Выходим…' : 'Выйти'}</span><span>→</span></button>
                </nav>
              </section>
            </div>
          )}
        </>
      ) : (
        <Link className="login-button" to="/login" aria-disabled={loading}>{loading ? 'Проверяем…' : 'Войти'}</Link>
      )}
    </header>
  )
}
