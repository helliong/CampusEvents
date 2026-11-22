import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import acidEllipse from './assets/figma/ellipse-acid.svg'
import { CookieConsent } from './components/CookieConsent'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { eventDate, getEventsForNextMonth, hasEventEnded, useEvents } from './data/events'
import type { EventItem } from './data/events'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { MyEventsPage, NotificationsPage, ProfilePage, SettingsPage } from './pages/AccountPages'
import { CalendarPage } from './pages/CalendarPage'
import { EventPage } from './pages/EventPage'
import { PrivacyPage, TermsPage } from './pages/LegalPages'
import { NotFoundPage } from './pages/NotFoundPage'
import { AdminPage } from './pages/AdminPage'

const filters = ['Все события', 'Сегодня', 'Эта неделя', 'Лекции', 'Хакатоны', 'Спорт', 'Прошедшие']
const introStorageKey = 'campus-events-intro-seen'
type IntroState = 'idle' | 'playing'

function EventCard({ event }: { event: EventItem }) {
  const availability = hasEventEnded(event) ? 'Событие завершено' : event.availability

  return (
    <article className="event-card">
      <Link className="event-card__poster" to={`/events/${event.slug}`} aria-label={`Открыть событие «${event.title}»`}>
        <div className="event-card__accent" />
        <img className="event-card__circle" src={acidEllipse} alt="" />
        <span className="event-card__day">{event.day}</span>
      </Link>
      <div className="event-card__content">
        <div className="event-card__eyebrow">
          <span>{event.categoryName}</span>
          <time>{event.date}</time>
        </div>
        <h3><Link to={`/events/${event.slug}`}>{event.title}</Link></h3>
        <p>{event.meta}</p>
        <div className="event-card__divider" />
        <Link className="event-card__availability" to={`/events/${event.slug}`}>
          <span>{availability}</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  )
}

function eventCountLabel(count: number) {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) return `${count} событий`
  if (mod10 === 1) return `${count} событие`
  if (mod10 >= 2 && mod10 <= 4) return `${count} события`
  return `${count} событий`
}

function HeroSection({ upcomingCount }: { upcomingCount: number }) {
  const now = new Date()
  const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(now)
  const month = new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(now).replace('.', '')

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <p className="mono-label signal-text">Единая афиша кампуса / {now.getFullYear()}</p>
        <h1 id="hero-title">События,<br />которые стоит<br /><span className="hero__highlight">посетить</span></h1>
        <p className="hero__description">Лекции, хакатоны, спорт и культура — без потерянных ссылок и бумажных объявлений.</p>
      </div>
      <aside className="today-panel" aria-label="События сегодня">
        <span className="mono-label acid-text">Сегодня / {weekday}</span>
        <strong>{now.getDate()}<br />{month}</strong>
        <Link to="/events" className="mono-label">{eventCountLabel(upcomingCount)} в ближайший месяц ↘</Link>
      </aside>
    </section>
  )
}

function EditorChoice() {
  return (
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
  )
}

function HomePage() {
  const { data: events = [], isError, isLoading } = useEvents()
  const [introState] = useState<IntroState>(() => {
    if (window.localStorage.getItem(introStorageKey)) return 'idle'
    return 'playing'
  })

  useEffect(() => {
    if (introState === 'playing') window.localStorage.setItem(introStorageKey, 'true')
  }, [introState])

  const upcomingEvents = useMemo(() => getEventsForNextMonth(events), [events])

  return (
    <main className={`catalog-page${introState === 'playing' ? ' catalog-page--first-visit' : ''}`} id="top">
      <Header />
      <HeroSection upcomingCount={upcomingEvents.length} />
      <section className="events-section" aria-labelledby="upcoming-events-title">
        <div className="section-heading">
          <h2 id="upcoming-events-title">Ближайшие / {upcomingEvents.length}</h2>
          <div className="view-switch"><Link to="/events">Вся афиша ↗</Link></div>
        </div>
        {isLoading ? (
          <p className="empty-state">Загружаем ближайшие события…</p>
        ) : isError ? (
          <p className="empty-state">Не удалось загрузить события. Попробуйте обновить страницу.</p>
        ) : upcomingEvents.length > 0 ? (
          <div className="event-grid">{upcomingEvents.map((event) => <EventCard event={event} key={event.title} />)}</div>
        ) : (
          <p className="empty-state">В ближайший месяц событий нет. <Link to="/events">Посмотреть всю афишу →</Link></p>
        )}
      </section>
      <EditorChoice />
      <Footer />
    </main>
  )
}

function CatalogPage() {
  const { data: events = [], isError, isLoading } = useEvents()
  const [activeFilter, setActiveFilter] = useState('Все события')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const now = useMemo(() => new Date(), [])
  const today = useMemo(() => {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }, [now])

  const visibleEvents = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLocaleLowerCase('ru')
    return events.filter((event) => {
      const date = eventDate(event)
      const isPast = hasEventEnded(event, now)
      const weekEnd = new Date(today)
      weekEnd.setDate(weekEnd.getDate() + 7)
      const categoryByFilter: Record<string, string> = { Лекции: 'Лекция', Хакатоны: 'Хакатон', Спорт: 'Спорт' }
      const categoryMatches = activeFilter === 'Прошедшие'
        ? isPast
        : !isPast && (activeFilter === 'Все события'
        || (activeFilter === 'Сегодня' && date.getTime() === today.getTime())
        || (activeFilter === 'Эта неделя' && date >= today && date <= weekEnd)
        || categoryByFilter[activeFilter] === event.categoryName)
      const queryMatches = !normalizedQuery || `${event.title} ${event.categoryName} ${event.meta} ${event.tags.map((tag) => tag.name).join(' ')}`.toLocaleLowerCase('ru').includes(normalizedQuery)
      return categoryMatches && queryMatches
    })
  }, [activeFilter, deferredQuery, events, now, today])

  return (
    <main className="catalog-page page-enter" id="top">
      <Header />

      <section className="discovery" aria-label="Поиск и фильтры">
        <form className="search" onSubmit={(event) => event.preventDefault()}>
          <label className="sr-only" htmlFor="event-search">Найти мероприятие</label>
          <input id="event-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти лекцию, турнир или хакатон" />
          <span className="search__status" aria-live="polite">{query.trim() ? `Найдено: ${visibleEvents.length}` : 'Живой поиск'}</span>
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
          <h2 id="events-title">{activeFilter === 'Прошедшие' ? 'Прошедшие события' : 'Все события'} / {visibleEvents.length}</h2>
          <div className="view-switch" aria-label="Вид каталога">
            <button className="view-switch__active" type="button">Сетка</button><span>·</span><Link to="/calendar">Календарь</Link>
          </div>
        </div>
        {isLoading ? (
          <p className="empty-state">Загружаем афишу…</p>
        ) : isError ? (
          <p className="empty-state">Не удалось загрузить афишу. Проверьте подключение к серверу.</p>
        ) : visibleEvents.length > 0 ? (
          <div className="event-grid">{visibleEvents.map((event) => <EventCard event={event} key={event.title} />)}</div>
        ) : (
          <p className="empty-state">По этому запросу событий пока нет.</p>
        )}
      </section>

      <Footer />
    </main>
  )
}

export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<CatalogPage />} />
        <Route path="/events/:slug" element={<EventPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/my-events" element={<MyEventsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <CookieConsent />
    </>
  )
}
