import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from './auth'

export type AdminEvent = {
  id: string; slug: string; title: string; summary: string; description: string
  startsAt: string; endsAt: string; location: string; capacity: number | null
  confirmedCount: number; pendingCount: number; waitlistedCount: number
  availableCount: number | null; registrationRequired: boolean
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'FINISHED'
  category: { id: string; slug: string; name: string }; program: string[]
}
export type Category = { id: string; slug: string; name: string }
export type EventPayload = Omit<AdminEvent, 'id' | 'status' | 'category' | 'confirmedCount' | 'pendingCount' | 'waitlistedCount' | 'availableCount'> & { categoryId: string }
export type Registration = { id: string; eventId: string; userId: string; displayName: string; email: string; status: 'PENDING' | 'CONFIRMED' | 'WAITLISTED' | 'REJECTED' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW'; registeredAt: string }

export function useAdminEvents() { return useQuery({ queryKey: ['admin', 'events'], queryFn: () => apiFetch<AdminEvent[]>('/api/admin/events') }) }
export function useCategories() { return useQuery({ queryKey: ['admin', 'categories'], queryFn: () => apiFetch<Category[]>('/api/admin/categories') }) }
export function useRegistrations(eventId?: string) { return useQuery({ queryKey: ['admin', 'registrations', eventId], queryFn: () => apiFetch<Registration[]>(`/api/admin/events/${eventId}/registrations`), enabled: Boolean(eventId) }) }
export function useSaveEvent() {
  const client = useQueryClient()
  return useMutation({ mutationFn: ({ id, payload }: { id?: string; payload: EventPayload }) => apiFetch<AdminEvent>(id ? `/api/admin/events/${id}` : '/api/admin/events', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) }), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'events'] }); void client.invalidateQueries({ queryKey: ['events'] }) } })
}
export function useChangeEventStatus() {
  const client = useQueryClient()
  return useMutation({ mutationFn: ({ id, action }: { id: string; action: 'publish' | 'cancel' }) => apiFetch<AdminEvent>(`/api/admin/events/${id}/${action}`, { method: 'POST' }), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'events'] }); void client.invalidateQueries({ queryKey: ['events'] }) } })
}
export function useChangeRegistrationStatus(eventId?: string) {
  const client = useQueryClient()
  return useMutation({ mutationFn: ({ id, status }: { id: string; status: Registration['status'] }) => apiFetch<Registration>(`/api/admin/registrations/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'registrations', eventId] }); void client.invalidateQueries({ queryKey: ['admin', 'events'] }); void client.invalidateQueries({ queryKey: ['my-registrations'] }) } })
}
