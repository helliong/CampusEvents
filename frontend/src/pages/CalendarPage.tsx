import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { useEvents } from '../data/events'

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

function toISODate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function buildCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1)
  const mondayOffset = (firstDay.getDay() + 6) % 7
  const todayISO = toISODate(new Date())

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, index - mondayOffset + 1)
    return {
      date,
      isCurrentMonth: date.getMonth() === month,
      isToday: toISODate(date) === todayISO,
      iso: toISODate(date),
    }
  })
}

export function CalendarPage() {
  const { data: events = [], isError, isLoading } = useEvents()
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(2027, 4, 1))
  const days = useMemo(() => buildCalendarDays(visibleMonth.getFullYear(), visibleMonth.getMonth()), [visibleMonth])
  const monthKey = `${visibleMonth.getFullYear()}-${visibleMonth.getMonth()}`

  function changeMonth(offset: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  return (
    <main className="calendar-page">
      <Header />

      <section className="calendar-hero">
        <div>
          <span className="calendar-hero__index">Расписание / 2027</span>
          <h1>Календарь<br />кампуса</h1>
        </div>
        <p>Все лекции, турниры, хакатоны и культурные события — в одном расписании.</p>
      </section>

      <section className="calendar" aria-label={`Календарь: ${monthNames[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}`}>
        <header className="calendar__toolbar">
          <h2 className="calendar__month-title" key={monthKey}>{monthNames[visibleMonth.getMonth()]} <span>{visibleMonth.getFullYear()}</span></h2>
          <div className="calendar__controls">
            <button type="button" onClick={() => changeMonth(-1)} aria-label="Предыдущий месяц">←</button>
            <button type="button" onClick={() => setVisibleMonth(new Date())}>Сегодня</button>
            <button type="button" onClick={() => changeMonth(1)} aria-label="Следующий месяц">→</button>
          </div>
        </header>

        <div className="calendar__weekdays" aria-hidden="true">
          {weekdays.map((weekday) => <span key={weekday}>{weekday}</span>)}
        </div>

        <div className="calendar__grid" key={monthKey}>
          {days.map((day, dayIndex) => {
            const dayEvents = events.filter((event) => event.dateISO === day.iso)
            return (
              <article
                className={`${day.isCurrentMonth ? 'calendar-day' : 'calendar-day calendar-day--muted'}${day.isToday ? ' calendar-day--today' : ''}`}
                key={day.iso}
                style={{ '--day-delay': `${dayIndex * 8}ms` } as CSSProperties}
              >
                <time dateTime={day.iso}>{day.date.getDate()}</time>
                <div className="calendar-day__events">
                  {dayEvents.map((event) => (
                    <Link className={`calendar-event calendar-event--${event.categoryName.toLocaleLowerCase('ru')}`} to={`/events/${event.slug}`} key={event.title}>
                      <span>{event.categoryName}</span>
                      <strong>{event.title}</strong>
                      <small>{event.meta.split(' · ')[0]}</small>
                    </Link>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
        {isLoading && <p className="calendar__status">Загружаем события…</p>}
        {isError && <p className="calendar__status">Не удалось загрузить события.</p>}
      </section>

      <Footer />
    </main>
  )
}
