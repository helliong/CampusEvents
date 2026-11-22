import { useQuery } from '@tanstack/react-query'

export type EventItem = {
  availability: string
  availableCount: number | null
  capacity: number | null
  category: { id: string, slug: string, name: string }
  categoryName: string
  confirmedCount: number
  attendedCount: number
  pendingCount: number
  waitlistedCount: number
  averageRating: number
  reviewCount: number
  date: string
  dateISO: string
  description: string
  day: string
  endsAt: string
  id: string
  location: string
  meta: string
  program: string[]
  registrationRequired: boolean
  slug: string
  startsAt: string
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'FINISHED'
  summary: string
  tags: Array<{ id: string, slug: string, name: string }>
  title: string
}

type EventApiItem = Omit<EventItem, 'availability' | 'categoryName' | 'date' | 'dateISO' | 'day' | 'meta'>

class EventsApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function localISODate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date)
}

function availabilityLabel(event: EventApiItem) {
  if (!event.registrationRequired) return 'Свободный вход'
  if (event.availableCount === null) return 'Регистрация открыта'
  if (event.availableCount === 0) return 'Лист ожидания'
  return `Осталось ${event.availableCount} мест`
}

function toEventItem(event: EventApiItem): EventItem {
  const start = new Date(event.startsAt)
  const end = new Date(event.endsAt)
  return {
    ...event,
    availability: availabilityLabel(event),
    categoryName: event.category.name,
    date: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(start),
    dateISO: localISODate(start),
    day: `${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`,
    meta: `${formatTime(start)}—${formatTime(end)} · ${event.location}`,
  }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new EventsApiError(response.status, body?.message ?? 'Не удалось загрузить мероприятия.')
  }
  return response.json() as Promise<T>
}

async function fetchEvents() {
  return (await request<EventApiItem[]>('/api/events')).map(toEventItem)
}

async function fetchEvent(slug: string) {
  return toEventItem(await request<EventApiItem>(`/api/events/${encodeURIComponent(slug)}`))
}

export function useEvents() {
  return useQuery({ queryKey: ['events'], queryFn: fetchEvents })
}

export function useEvent(slug: string | undefined) {
  return useQuery({
    queryKey: ['events', slug],
    queryFn: () => fetchEvent(slug!),
    enabled: Boolean(slug),
  })
}

export function isEventNotFound(error: unknown) {
  return error instanceof EventsApiError && error.status === 404
}

function atStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function eventDate(event: EventItem) {
  const [year, month, day] = event.dateISO.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function hasEventEnded(event: EventItem, now = new Date()) {
  return new Date(event.endsAt).getTime() <= now.getTime()
}

export function getEventsForNextMonth(items: EventItem[], now = new Date()) {
  const start = atStartOfDay(now)
  const end = new Date(start)
  end.setMonth(end.getMonth() + 1)

  return items
    .filter((event) => {
      const date = eventDate(event)
      return !hasEventEnded(event, now) && date <= end
    })
    .sort((left, right) => eventDate(left).getTime() - eventDate(right).getTime())
}
