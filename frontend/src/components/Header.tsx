import { Link, NavLink } from 'react-router-dom'

export function Header() {
  return (
    <header className="site-header">
      <Link className="brand" to="/#top" aria-label="CampusEvents — на главную">
        <span>Campus/</span>
        <span>Events</span>
      </Link>
      <nav className="site-nav" aria-label="Основная навигация">
        <NavLink to="/events">Афиша</NavLink>
        <NavLink to="/calendar">Календарь</NavLink>
        <Link to="/login?returnTo=/my-events" title="Войдите, чтобы увидеть свои события">Мои события</Link>
      </nav>
      <Link className="login-button" to="/login">Войти</Link>
    </header>
  )
}
