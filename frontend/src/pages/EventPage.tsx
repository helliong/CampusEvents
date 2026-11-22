import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import acidEllipse from '../assets/figma/ellipse-acid.svg'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { eventDate, hasEventEnded, isEventNotFound, useEvent } from '../data/events'
import { NotFoundPage } from './NotFoundPage'
import { useAuth } from '../auth/AuthContext'
import { apiFetch } from '../api/auth'
import { useMyRegistrations } from '../api/registrations'
import { useReviews, useSaveReview } from '../api/engagement'

const eventRegistrationStatus: Record<string, string> = {
  PENDING: 'Заявка на рассмотрении',
  CONFIRMED: 'Участие подтверждено',
  WAITLISTED: 'Вы в листе ожидания',
  REJECTED: 'Заявка отклонена',
  CANCELLED: 'Регистрация отменена',
  ATTENDED: 'Событие посещено',
  NO_SHOW: 'Событие не посещено',
}

function categoryClass(category: string) {
  if (category === 'Лекция') return 'lecture'
  if (category === 'Спорт') return 'sport'
  return 'hackathon'
}

export function EventPage() {
  const { slug } = useParams()
  const { data: event, error, isLoading } = useEvent(slug)
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const myRegistrations = useMyRegistrations(Boolean(user))
  const reviews = useReviews(event?.id)
  const saveReview = useSaveReview(event?.id)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const registration = useMutation({
    mutationFn: (eventId: string) => apiFetch(`/api/events/${eventId}/registrations`, { method: 'POST' }),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['my-registrations'] }) },
  })

  useEffect(() => {
    if (!event) return
    const previousTitle = document.title
    document.title = `${event.title} — CampusEvents`
    window.scrollTo({ top: 0 })
    return () => { document.title = previousTitle }
  }, [event])

  if (isLoading) {
    return <main className="event-page"><Header /><p className="empty-state">Загружаем событие…</p></main>
  }
  if (isEventNotFound(error)) return <NotFoundPage />
  if (!event) {
    return <main className="event-page"><Header /><p className="empty-state">Не удалось загрузить событие. Попробуйте обновить страницу.</p><Footer /></main>
  }

  const [time, ...placeParts] = event.meta.split(' · ')
  const place = placeParts.join(' · ')
  const fullDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    year: 'numeric',
  }).format(eventDate(event))
  const existingRegistration = myRegistrations.data?.find((item) => item.event.id === event.id)
  const isPast = hasEventEnded(event)

  return (
    <main className="event-page">
      <Header />

      <Link className="event-page__back" to="/events">← Вернуться к афише</Link>

      <section className="event-detail-hero" aria-labelledby="event-title">
        <div className="event-detail-hero__copy">
          <div className="event-detail-hero__eyebrow">
            <span>{event.categoryName}</span>
            <time dateTime={event.dateISO}>{event.date}</time>
          </div>
          <h1 id="event-title">{event.title}</h1>
          <p>{event.summary}</p>
        </div>

        <div className={`event-detail-poster event-detail-poster--${categoryClass(event.categoryName)}`} aria-hidden="true">
          <span className="event-detail-poster__category">{event.categoryName}</span>
          <img src={acidEllipse} alt="" />
          <strong>{event.day}</strong>
          <span className="event-detail-poster__year">{event.dateISO.slice(0, 4)}</span>
        </div>
      </section>

      <section className="event-detail" id="about" aria-label="Информация о событии">
        <aside className="event-detail__facts">
          <dl>
            <div>
              <dt>Дата</dt>
              <dd><time dateTime={event.dateISO}>{fullDate}</time></dd>
            </div>
            <div>
              <dt>Время</dt>
              <dd>{time}</dd>
            </div>
            <div>
              <dt>Место</dt>
              <dd>{place}</dd>
            </div>
            <div>
              <dt>Участие</dt>
              <dd>{isPast ? 'Событие завершено' : event.availability}</dd>
            </div>
          </dl>
          {event.registrationRequired && (
            <div className="event-registration">
              {existingRegistration ? (
                <div className={`event-registration__status event-registration__status--${existingRegistration.status.toLowerCase()}`}>
                  <strong>{eventRegistrationStatus[existingRegistration.status]}</strong>
                  <small>Повторная подача заявки недоступна</small>
                </div>
              ) : isPast ? (
                <div className="event-registration__status">
                  <strong>Регистрация завершена</strong>
                  <small>Событие уже прошло</small>
                </div>
              ) : user ? <button type="button" disabled={registration.isPending || registration.isSuccess || myRegistrations.isLoading} onClick={() => registration.mutate(event.id)}>{registration.isSuccess ? 'Заявка отправлена' : registration.isPending ? 'Отправляем…' : myRegistrations.isLoading ? 'Проверяем заявку…' : 'Подать заявку'}</button> : <Link to={`/login?returnTo=/events/${event.slug}`}>Войти и подать заявку</Link>}
              {registration.isError && <small>Не удалось отправить заявку. Попробуйте ещё раз.</small>}
            </div>
          )}
        </aside>

        <article className="event-detail__content">
          <span className="mono-label">О событии</span>
          <h2>Всё, что нужно знать</h2>
          <p>{event.description}</p>

          <div className="event-program">
            <span className="mono-label">В программе</span>
            <ol>
              {event.program.map((item, index) => (
                <li key={item}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{item}</strong>
                </li>
              ))}
            </ol>
          </div>

          <section className="event-reviews" aria-labelledby="event-reviews-title">
            <span className="mono-label">Отзывы / {event.reviewCount}</span>
            <h2 id="event-reviews-title">Оценка участников {event.reviewCount > 0 ? `${event.averageRating.toFixed(1)} / 5` : ''}</h2>
            {existingRegistration?.status === 'ATTENDED' && <form onSubmit={(formEvent) => { formEvent.preventDefault(); saveReview.mutate({ rating, comment }, { onSuccess: () => setComment('') }) }}>
              <label>Оценка<select value={rating} onChange={(changeEvent) => setRating(Number(changeEvent.target.value))}>{[5, 4, 3, 2, 1].map((value) => <option value={value} key={value}>{value} / 5</option>)}</select></label>
              <label>Ваш отзыв<textarea maxLength={1200} rows={4} value={comment} onChange={(changeEvent) => setComment(changeEvent.target.value)} placeholder="Что вам понравилось и что можно улучшить?" /></label>
              <button type="submit" disabled={saveReview.isPending}>{saveReview.isPending ? 'Сохраняем…' : 'Опубликовать отзыв'}</button>
              {saveReview.isError && <small>{saveReview.error.message}</small>}
            </form>}
            <div className="event-reviews__list">
              {reviews.data?.map((review) => <article key={review.id}><div><strong>{review.displayName}</strong><span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div>{review.comment && <p>{review.comment}</p>}<time>{new Date(review.createdAt).toLocaleDateString('ru-RU')}</time></article>)}
              {!reviews.isLoading && reviews.data?.length === 0 && <p>Отзывов пока нет — первый появится после посещения события.</p>}
            </div>
          </section>
        </article>
      </section>

      <Footer />
    </main>
  )
}
