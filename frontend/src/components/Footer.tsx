import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function Footer() {
  const currentYear = new Date().getFullYear()
  const { user, loading } = useAuth()
  const myEventsPath = user || loading ? '/my-events' : '/login?returnTo=/my-events'
  return (
    <footer className="site-footer">
      <div className="site-footer__top">
        <Link className="site-footer__brand" to="/" aria-label="CampusEvents — на главную">
          <span>Campus/</span>
          <span>Events</span>
        </Link>

        <div className="site-footer__column">
          <span className="site-footer__caption">Навигация</span>
          <Link to="/events">Афиша</Link>
          <Link to="/calendar">Календарь</Link>
          <Link to={myEventsPath}>Мои события</Link>
        </div>

        <div className="site-footer__column">
          <span className="site-footer__caption">Организаторам</span>
          <a href="/#propose">Предложить событие</a>
          <a href="mailto:events@campus.ru">events@campus.ru</a>
        </div>

        <p className="site-footer__statement">Университетская жизнь не должна теряться в чатах и на стенах.</p>
      </div>

      <div className="site-footer__bottom">
        <span>© {currentYear} CampusEvents</span>
        <div>
          <Link to="/privacy">Политика конфиденциальности</Link>
          <Link to="/terms">Условия использования</Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event('campus:open-cookies'))}>Настройки cookies</button>
        </div>
      </div>
    </footer>
  )
}
