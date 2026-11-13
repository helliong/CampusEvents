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
  { category: 'Хакатон', date: '18 мая', dateISO: '2027-05-18', day: '18/05', title: 'AI Campus Hackathon', meta: '10:00—20:00 · Корпус Б · 304', availability: 'Осталось 42 места' },
  { category: 'Лекция', date: '20 мая', dateISO: '2027-05-20', day: '20/05', title: 'Как города учатся думать', meta: '18:30—20:00 · Актовый зал', availability: 'Свободный вход' },
  { category: 'Спорт', date: '22 мая', dateISO: '2027-05-22', day: '22/05', title: 'Ночной забег по кампусу', meta: '21:00—23:00 · Стадион', availability: 'Осталось 18 мест' },
]
