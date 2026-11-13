import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="not-found">
      <header className="not-found__header">
        <Link className="brand" to="/">
          <span>Campus/</span>
          <span>Events</span>
        </Link>
        <span>Ошибка маршрута / 404</span>
      </header>

      <section className="not-found__content">
        <div className="not-found__number" aria-hidden="true">
          <span>4</span><span>0</span><span>4</span>
        </div>
        <div className="not-found__message">
          <p>Похоже, это событие уже закончилось или ссылка ведёт не в тот корпус.</p>
          <Link to="/">Вернуться к афише ↗</Link>
        </div>
      </section>

      <footer className="not-found__footer">
        <span>Точка назначения не найдена</span>
        <span>CampusEvents · 2027</span>
      </footer>
    </main>
  )
}
