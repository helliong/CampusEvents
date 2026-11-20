import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { useAdminEvents, useCategories, useChangeEventStatus, useChangeRegistrationStatus, useCheckIn, useRegistrations, useSaveEvent, useTags } from '../api/admin'
import type { AdminEvent, EventPayload, Registration } from '../api/admin'

const emptyForm = { slug: '', title: '', summary: '', description: '', startsAt: '', endsAt: '', location: '', capacity: '', registrationRequired: true, categoryId: '', tagIds: [] as string[], program: '' }
type EventForm = typeof emptyForm
function localDateTime(value: string) { const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
function formFromEvent(event: AdminEvent): EventForm { return { slug: event.slug, title: event.title, summary: event.summary, description: event.description, startsAt: localDateTime(event.startsAt), endsAt: localDateTime(event.endsAt), location: event.location, capacity: event.capacity?.toString() ?? '', registrationRequired: event.registrationRequired, categoryId: event.category.id, tagIds: event.tags.map((tag) => tag.id), program: event.program.join('\n') } }
const statusNames: Record<string, string> = { DRAFT: 'Черновик', PUBLISHED: 'Опубликовано', CANCELLED: 'Отменено', FINISHED: 'Завершено', PENDING: 'Новая', CONFIRMED: 'Подтверждена', WAITLISTED: 'Лист ожидания', REJECTED: 'Отклонена', ATTENDED: 'Посетил', NO_SHOW: 'Не пришёл' }
function applicationsLabel(count: number) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} новых заявок`
  if (last === 1) return `${count} новая заявка`
  if (last >= 2 && last <= 4) return `${count} новые заявки`
  return `${count} новых заявок`
}

export function AdminPage() {
  const { user, loading } = useAuth()
  const { data: events = [], isLoading } = useAdminEvents()
  const { data: categories = [] } = useCategories()
  const { data: tags = [] } = useTags()
  const [selectedId, setSelectedId] = useState<string>()
  const [editingId, setEditingId] = useState<string>()
  const [form, setForm] = useState<EventForm>(emptyForm)
  const [message, setMessage] = useState('')
  const save = useSaveEvent(); const changeStatus = useChangeEventStatus()
  const checkIn = useCheckIn()
  const registrations = useRegistrations(selectedId); const changeRegistration = useChangeRegistrationStatus(selectedId)
  const selected = useMemo(() => events.find((event) => event.id === selectedId), [events, selectedId])
  if (loading) return <main className="admin-page"><Header /><p className="empty-state">Проверяем доступ…</p></main>
  if (!user) return <Navigate to="/login?returnTo=/admin" replace />
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />

  function setField<K extends keyof EventForm>(key: K, value: EventForm[K]) { setForm((current) => ({ ...current, [key]: value })) }
  function edit(event?: AdminEvent) { setEditingId(event?.id); setForm(event ? formFromEvent(event) : { ...emptyForm, categoryId: categories[0]?.id ?? '' }); setMessage(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  async function submit(event: FormEvent) {
    event.preventDefault(); setMessage('')
    const payload: EventPayload = { slug: form.slug, title: form.title, summary: form.summary, description: form.description, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), location: form.location, capacity: form.capacity ? Number(form.capacity) : null, registrationRequired: form.registrationRequired, categoryId: form.categoryId || categories[0]?.id || '', tagIds: form.tagIds, program: form.program.split('\n').filter(Boolean) }
    try { const saved = await save.mutateAsync({ id: editingId, payload }); setEditingId(saved.id); setSelectedId(saved.id); setMessage('Событие сохранено') } catch (error) { setMessage(error instanceof Error ? error.message : 'Не удалось сохранить событие') }
  }

  return <main className="admin-page"><Header />
    <section className="admin-hero"><div><span className="mono-label acid-text">Панель управления</span><h1>События<br />кампуса</h1></div><button className="admin-primary" onClick={() => edit()}>+ Новое событие</button></section>
    <section className="admin-layout">
      <form className="admin-editor" onSubmit={submit}>
        <div className="admin-section-title"><div><span className="mono-label">Редактор</span><h2>{editingId ? 'Редактировать событие' : 'Новое событие'}</h2></div>{editingId && <button type="button" onClick={() => edit()}>Очистить</button>}</div>
        <label>Название<input required maxLength={240} value={form.title} onChange={(e) => setField('title', e.target.value)} /></label>
        <div className="admin-form-row"><label>URL события<input placeholder="campus-event" value={form.slug} onChange={(e) => setField('slug', e.target.value)} /></label><label>Категория<select required value={form.categoryId || categories[0]?.id || ''} onChange={(e) => setField('categoryId', e.target.value)}>{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label></div>
        <label>Краткое описание<textarea required maxLength={600} rows={3} value={form.summary} onChange={(e) => setField('summary', e.target.value)} /></label>
        <label>Полное описание<textarea required rows={7} value={form.description} onChange={(e) => setField('description', e.target.value)} /></label>
        <div className="admin-form-row"><label>Начало<input required type="datetime-local" value={form.startsAt} onChange={(e) => setField('startsAt', e.target.value)} /></label><label>Окончание<input required type="datetime-local" value={form.endsAt} onChange={(e) => setField('endsAt', e.target.value)} /></label></div>
        <div className="admin-form-row"><label>Место<input required value={form.location} onChange={(e) => setField('location', e.target.value)} /></label><label>Количество мест<input type="number" min="1" placeholder="Без лимита" value={form.capacity} onChange={(e) => setField('capacity', e.target.value)} /></label></div>
        <label>Программа <small>Каждый пункт с новой строки</small><textarea rows={6} value={form.program} onChange={(e) => setField('program', e.target.value)} /></label>
        <fieldset className="admin-tags"><legend>Теги</legend>{tags.map((tag) => <label key={tag.id}><input type="checkbox" checked={form.tagIds.includes(tag.id)} onChange={(e) => setField('tagIds', e.target.checked ? [...form.tagIds, tag.id] : form.tagIds.filter((id) => id !== tag.id))} /> {tag.name}</label>)}</fieldset>
        <label className="admin-check"><input type="checkbox" checked={form.registrationRequired} onChange={(e) => setField('registrationRequired', e.target.checked)} /> Требуется регистрация</label>
        {message && <p className="admin-message" aria-live="polite">{message}</p>}<button className="admin-primary" disabled={save.isPending}>{save.isPending ? 'Сохраняем…' : 'Сохранить событие'}</button>
      </form>
      <section className="admin-events"><div className="admin-section-title"><div><span className="mono-label">Все события / {events.length}</span><h2>Публикации</h2></div></div>
        <form className="admin-check-in" onSubmit={(submitEvent) => { submitEvent.preventDefault(); const formData = new FormData(submitEvent.currentTarget); checkIn.mutate(String(formData.get('token') ?? '').trim(), { onSuccess: () => submitEvent.currentTarget.reset() }) }}><span className="mono-label">Контроль входа</span><h3>Сканирование QR</h3><div><input name="token" required placeholder="Отсканируйте QR или вставьте токен" /><button type="submit" disabled={checkIn.isPending}>Подтвердить вход</button></div>{checkIn.isSuccess && <p>Вход подтверждён: {checkIn.data.displayName}</p>}{checkIn.isError && <p data-error>{checkIn.error.message}</p>}</form>
        {isLoading ? <p>Загружаем…</p> : events.map((item) => <article className={selectedId === item.id ? 'admin-event admin-event--active' : 'admin-event'} key={item.id} onClick={() => setSelectedId(item.id)}><div><span className={`admin-status admin-status--${item.status.toLowerCase()}`}>{statusNames[item.status]}</span><strong>{item.title}</strong><small>{new Date(item.startsAt).toLocaleString('ru-RU')} · {item.location}</small><small>{item.confirmedCount}{item.capacity ? ` / ${item.capacity}` : ''} подтверждено{item.attendedCount > 0 && <> · {item.attendedCount} посетили</>}{item.pendingCount > 0 && <> · <b className="admin-event__applications">{applicationsLabel(item.pendingCount)}</b></>}{item.waitlistedCount > 0 && <> · {item.waitlistedCount} в ожидании</>}</small></div><div className="admin-event__actions"><button onClick={(e) => { e.stopPropagation(); edit(item) }}>Изменить</button>{item.status !== 'PUBLISHED' && <button onClick={(e) => { e.stopPropagation(); changeStatus.mutate({ id: item.id, action: 'publish' }) }}>Опубликовать</button>}{item.status !== 'CANCELLED' && <button onClick={(e) => { e.stopPropagation(); changeStatus.mutate({ id: item.id, action: 'cancel' }) }}>Отменить</button>}</div></article>)}
        {selected && <Applications eventTitle={selected.title} items={registrations.data ?? []} loading={registrations.isLoading} onStatus={(id, status) => changeRegistration.mutate({ id, status })} />}
      </section>
    </section><Footer /></main>
}

function Applications({ eventTitle, items, loading, onStatus }: { eventTitle: string; items: Registration[]; loading: boolean; onStatus: (id: string, status: Registration['status']) => void }) {
  return <section className="admin-applications"><span className="mono-label">Заявки</span><h2>{eventTitle}</h2>{loading ? <p>Загружаем…</p> : items.length === 0 ? <p className="admin-muted">Заявок пока нет.</p> : items.map((item) => { const final = ['CONFIRMED', 'REJECTED', 'CANCELLED', 'ATTENDED', 'NO_SHOW'].includes(item.status); return <article key={item.id}><div><strong>{item.displayName}</strong><span>{item.email}</span><small>{statusNames[item.status]} · {new Date(item.registeredAt).toLocaleString('ru-RU')}</small></div>{final ? <span className="admin-application-final">Решение принято</span> : <div><button onClick={() => onStatus(item.id, 'CONFIRMED')}>Подтвердить</button><button onClick={() => onStatus(item.id, 'WAITLISTED')}>В ожидание</button><button onClick={() => onStatus(item.id, 'REJECTED')}>Отклонить</button></div>}</article> })}</section>
}
