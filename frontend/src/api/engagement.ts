import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from './auth'

export type Review = { id: string; eventId: string; displayName: string; rating: number; comment: string; createdAt: string }
export type Notification = { id: string; eventId: string | null; eventSlug: string | null; type: string; title: string; message: string; readAt: string | null; createdAt: string }

async function publicFetch<T>(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw new Error('Не удалось загрузить данные')
  return response.json() as Promise<T>
}

export function useReviews(eventId?: string) {
  return useQuery({ queryKey: ['reviews', eventId], queryFn: () => publicFetch<Review[]>(`/api/events/${eventId}/reviews`), enabled: Boolean(eventId) })
}

export function useSaveReview(eventId?: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: { rating: number; comment: string }) => apiFetch<Review>(`/api/events/${eventId}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['reviews', eventId] }); void client.invalidateQueries({ queryKey: ['events'] }) },
  })
}

export function useNotifications(enabled = true) {
  return useQuery({ queryKey: ['notifications'], queryFn: () => apiFetch<Notification[]>('/api/me/notifications'), enabled })
}

export function useReadNotification() {
  const client = useQueryClient()
  return useMutation({ mutationFn: (id: string) => apiFetch<void>(`/api/me/notifications/${id}/read`, { method: 'POST' }), onSuccess: () => void client.invalidateQueries({ queryKey: ['notifications'] }) })
}
