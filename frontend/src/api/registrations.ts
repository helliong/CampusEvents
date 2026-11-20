import { useQuery } from '@tanstack/react-query'
import { apiFetch } from './auth'

export type MyRegistration = {
  id: string
  status: 'PENDING' | 'CONFIRMED' | 'WAITLISTED' | 'REJECTED' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW'
  registeredAt: string
  qrToken: string | null
  checkedInAt: string | null
  event: {
    id: string
    slug: string
    title: string
    startsAt: string
    endsAt: string
    location: string
    capacity: number | null
    confirmedCount: number
    category: { id: string; slug: string; name: string }
  }
}

export function useMyRegistrations(enabled = true) {
  return useQuery({
    queryKey: ['my-registrations'],
    queryFn: () => apiFetch<MyRegistration[]>('/api/me/registrations'),
    enabled,
  })
}
