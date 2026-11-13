import { Link } from 'react-router-dom'

export function Header() {
  return (
    <header className="site-header">
      <Link className="brand" to="/#top" aria-label="CampusEvents — на главную">
        <span>Campus/</span>
        <span>Events</span>
      </Link>
      <nav className="site-nav" aria-label="Основная навигация">
        <Link to="/#events">Афиша</Link>
        <Link to="/#calendar">Календарь</Link>
        <Link to="/#my-events">Мои события</Link>
      </nav>
      <Link className="login-button" to="/login">Войти</Link>
    </header>
  )
}
