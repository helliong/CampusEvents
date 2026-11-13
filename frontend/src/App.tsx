import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Route, Routes } from 'react-router-dom'
import acidEllipse from './assets/figma/ellipse-acid.svg'
import { CookieConsent } from './components/CookieConsent'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { PrivacyPage, TermsPage } from './pages/LegalPages'
import { NotFoundPage } from './pages/NotFoundPage'

type EventItem = {
  availability: string
  category: string
  date: string
  day: string
  meta: string
  title: string
}

const events: EventItem[] = [
  { category: 'Хакатон', date: '18 мая', day: '18/05', title: 'AI Campus Hackathon', meta: '10:00—20:00 · Корпус Б · 304', availability: 'Осталось 42 места' },
  { category: 'Лекция', date: '20 мая', day: '18/05', title: 'Как города учатся думать', meta: '18:30—20:00 · Актовый зал', availability: 'Свободный вход' },
  { category: 'Спорт', date: '22 мая', day: '18/05', title: 'Ночной забег по кампусу', meta: '21:00—23:00 · Стадион', availability: 'Осталось 18 мест' },
]

const filters = ['Все события', 'Сегодня', 'Эта неделя', 'Лекции', 'Хакатоны', 'Спорт']

function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="event-card">
      <div className="event-card__poster" aria-hidden="true">
        <div className="event-card__accent" />
        <img className="event-card__circle" src={acidEllipse} alt="" />
        <span className="event-card__day">{event.day}</span>
      </div>
      <div className="event-card__content">
        <div className="event-card__eyebrow">
          <span>{event.category}</span>
          <time>{event.date}</time>
        </div>
        <h3>{event.title}</h3>
        <p>{event.meta}</p>
        <div className="event-card__divider" />
        <a className="event-card__availability" href="#event-details">
          <span>{event.availability}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  )
}

function CatalogPage() {
  const [activeFilter, setActiveFilter] = useState('Все события')
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')

  const visibleEvents = useMemo(() => {
    const normalizedQuery = submittedQuery.trim().toLocaleLowerCase('ru')
    return events.filter((event) => {
      const normalizedFilter = activeFilter.toLocaleLowerCase('ru')
      const categoryMatches = activeFilter === 'Все события' || activeFilter === 'Сегодня' || activeFilter === 'Эта неделя' || normalizedFilter.startsWith(event.category.toLocaleLowerCase('ru'))
      const queryMatches = !normalizedQuery || `${event.title} ${event.category} ${event.meta}`.toLocaleLowerCase('ru').includes(normalizedQuery)
      return categoryMatches && queryMatches
    })
  }, [activeFilter, submittedQuery])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmittedQuery(query)
  }

  return (
    <main className="catalog-page" id="top">
      <Header />

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="mono-label signal-text">Единая афиша кампуса / Весна 2027</p>
          <h1 id="hero-title">События,<br />которые стоит<br />не пропустить</h1>
          <p className="hero__description">Лекции, хакатоны, спорт и культура — без потерянных ссылок и бумажных объявлений.</p>
        </div>
        <aside className="today-panel" aria-label="События сегодня">
          <span className="mono-label acid-text">Сегодня / четверг</span>
          <strong>13<br />ноя</strong>
          <a href="#events" className="mono-label">7 событий в кампусе ↘</a>
        </aside>
      </section>

      <section className="discovery" aria-label="Поиск и фильтры">
        <form className="search" onSubmit={handleSearch}>
          <label className="sr-only" htmlFor="event-search">Найти мероприятие</label>
          <input id="event-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти лекцию, турнир или хакатон" />
          <button type="submit">Поиск ↗</button>
        </form>
        <div className="filters" aria-label="Фильтры мероприятий">
          {filters.map((filter) => (
            <button className={filter === activeFilter ? 'filter-chip filter-chip--active' : 'filter-chip'} key={filter} type="button" aria-pressed={filter === activeFilter} onClick={() => setActiveFilter(filter)}>
              {filter}
            </button>
          ))}
        </div>
      </section>

      <section className="events-section" id="events" aria-labelledby="events-title">
        <div className="section-heading">
          <h2 id="events-title">Ближайшие / 24</h2>
          <div className="view-switch" aria-label="Вид каталога">
            <button className="view-switch__active" type="button">Сетка</button><span>·</span><button type="button">Календарь</button>
          </div>
        </div>
        {visibleEvents.length > 0 ? (
          <div className="event-grid">{visibleEvents.map((event) => <EventCard event={event} key={event.title} />)}</div>
        ) : (
          <p className="empty-state">По этому запросу событий пока нет.</p>
        )}
      </section>

      <section className="editor-choice" aria-label="Выбор редакции">
        <div className="editor-choice__copy">
          <span className="mono-label acid-text">Выбор редакции / 01</span>
          <h2>Фестиваль<br />открытых лабораторий</h2>
          <span className="mono-label">24 мая · 12:00 · Научный квартал</span>
        </div>
        <div className="editor-choice__date">
          <strong>24</strong>
          <span className="mono-label">Мая / суббота</span>
        </div>
      </section>

      <Footer />
    </main>
  )
}

export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <CookieConsent />
    </>
  )
}
