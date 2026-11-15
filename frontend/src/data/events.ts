export type EventItem = {
  availability: string
  category: string
  date: string
  dateISO: string
  day: string
  meta: string
  title: string
}

export const events: EventItem[] = [
  { category: 'Хакатон', date: '18 ноября', dateISO: '2026-11-18', day: '18/11', title: 'AI Campus Hackathon', meta: '10:00—20:00 · Корпус Б · 304', availability: 'Осталось 42 места' },
  { category: 'Лекция', date: '20 ноября', dateISO: '2026-11-20', day: '20/11', title: 'Как города учатся думать', meta: '18:30—20:00 · Актовый зал', availability: 'Свободный вход' },
  { category: 'Спорт', date: '22 ноября', dateISO: '2026-11-22', day: '22/11', title: 'Ночной забег по кампусу', meta: '21:00—23:00 · Стадион', availability: 'Осталось 18 мест' },
  { category: 'Лекция', date: '15 января', dateISO: '2027-01-15', day: '15/01', title: 'Наука в эпоху больших моделей', meta: '17:00—19:00 · Библиотека', availability: 'Регистрация открыта' },
  { category: 'Хакатон', date: '10 февраля', dateISO: '2027-02-10', day: '10/02', title: 'Green Tech Challenge', meta: '09:00—21:00 · Инженерный корпус', availability: 'Осталось 60 мест' },
  { category: 'Спорт', date: '24 мая', dateISO: '2027-05-24', day: '24/05', title: 'Кубок кампуса', meta: '12:00—18:00 · Стадион', availability: 'Свободный вход' },
]

function atStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function eventDate(event: EventItem) {
  const [year, month, day] = event.dateISO.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function getEventsForNextMonth(items: EventItem[], now = new Date()) {
  const start = atStartOfDay(now)
  const end = new Date(start)
  end.setMonth(end.getMonth() + 1)

  return items
    .filter((event) => {
      const date = eventDate(event)
      return date >= start && date <= end
    })
    .sort((left, right) => eventDate(left).getTime() - eventDate(right).getTime())
}
