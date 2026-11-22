import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { AuthUser } from '../api/auth'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { prepareAvatar, useAvatar, userInitials } from '../auth/avatar'
import { useAuth } from '../auth/AuthContext'
import { useMyRegistrations } from '../api/registrations'
import type { MyRegistration } from '../api/registrations'
import QRCode from 'qrcode'
import { useNotifications, useReadNotification } from '../api/engagement'

function AccountLayout({ index, title, children, animated = false }: { index: string, title: string, children: ReactNode, animated?: boolean }) {
  return (
    <main className={`account-page${animated ? ' page-enter' : ''}`}>
      <Header />
      <section className="account-page__hero">
        <span className="mono-label">Аккаунт / {index}</span>
        <h1>{title}</h1>
      </section>
      {children}
      <Footer />
    </main>
  )
}

function AvatarEditor({ user }: { user: AuthUser }) {
  const { avatar, setAvatar } = useAvatar(user.id)
  const [message, setMessage] = useState('')
  const [processing, setProcessing] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setProcessing(true)
    setMessage('')
    try {
      setAvatar(await prepareAvatar(file))
      setMessage('Фотография профиля обновлена.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось сохранить фотографию.')
    } finally {
      setProcessing(false)
      event.target.value = ''
    }
  }

  return (
    <>
      <div className="account-avatar">
        <button className="account-avatar__preview" type="button" onClick={() => fileInput.current?.click()} aria-label="Изменить фотографию профиля">
          {avatar ? <img src={avatar} alt="" /> : <span>{userInitials(user.displayName)}</span>}
        </button>
        <div>
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
        </div>
      </div>
      <div className="account-panel__content">
        <h2>Фотография профиля</h2>
        <p>Загрузите JPG, PNG или WebP размером до 5 МБ. Изображение будет обрезано до квадрата.</p>
        <div className="account-panel__actions">
          <button type="button" onClick={() => fileInput.current?.click()} disabled={processing}>{processing ? 'Обрабатываем…' : 'Выбрать фото'}</button>
          {avatar && <button type="button" onClick={() => { setAvatar(null); setMessage('Фотография удалена.') }}>Удалить</button>}
        </div>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} hidden />
        {message && <p className="account-panel__message" role="status">{message}</p>}
      </div>
    </>
  )
}

export function ProfilePage() {
  const { user, loading } = useAuth()

  if (loading) return null
  if (!user) return <Navigate to="/login?returnTo=/profile" replace />

  return (
    <AccountLayout index="01" title="Мой профиль" animated>
      <section className="account-panel" aria-labelledby="profile-details-title">
        <AvatarEditor user={user} />
      </section>
    </AccountLayout>
  )
}

export function SettingsPage() {
  const { user, loading, changeEmail, changePassword } = useAuth()
  const [emailState, setEmailState] = useState({ message: '', error: false, submitting: false })
  const [passwordState, setPasswordState] = useState({ message: '', error: false, submitting: false })
  if (loading) return null
  if (!user) return <Navigate to="/login?returnTo=/settings" replace />

  async function handleEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setEmailState({ message: '', error: false, submitting: true })
    try {
      await changeEmail(String(data.get('currentPassword') ?? ''), String(data.get('newEmail') ?? '').trim())
      setEmailState({ message: 'Электронная почта обновлена.', error: false, submitting: false })
      form.reset()
    } catch (error) {
      setEmailState({ message: error instanceof Error ? error.message : 'Не удалось изменить почту.', error: true, submitting: false })
    }
  }

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const currentPassword = String(data.get('currentPassword') ?? '')
    const newPassword = String(data.get('newPassword') ?? '')
    const confirmation = String(data.get('passwordConfirmation') ?? '')
    if (newPassword !== confirmation) {
      setPasswordState({ message: 'Новые пароли не совпадают.', error: true, submitting: false })
      return
    }
    setPasswordState({ message: '', error: false, submitting: true })
    try {
      await changePassword(currentPassword, newPassword)
      setPasswordState({ message: 'Пароль обновлён.', error: false, submitting: false })
      form.reset()
    } catch (error) {
      setPasswordState({ message: error instanceof Error ? error.message : 'Не удалось изменить пароль.', error: true, submitting: false })
    }
  }

  return (
    <AccountLayout index="02" title="Настройки" animated>
      <section className="account-panel" aria-label="Настройка фотографии">
        <AvatarEditor user={user} />
      </section>
      <section className="settings-section" aria-labelledby="email-settings-title">
        <div className="settings-section__label mono-label">Электронная почта</div>
        <div className="account-panel__content">
          <h2 id="email-settings-title">Изменить почту</h2>
          <form className="settings-form" onSubmit={handleEmail}>
            <label><span>Новая почта</span><input key={user.email} name="newEmail" type="email" defaultValue={user.email} autoComplete="email" required /></label>
            <label><span>Текущий пароль</span><input name="currentPassword" type="password" autoComplete="current-password" minLength={8} required /></label>
            <button type="submit" disabled={emailState.submitting}>{emailState.submitting ? 'Сохраняем…' : 'Сохранить почту'}</button>
            {emailState.message && <p className="settings-form__message" data-error={emailState.error} role="status">{emailState.message}</p>}
          </form>
        </div>
      </section>
      <section className="settings-section" aria-labelledby="password-settings-title">
        <div className="settings-section__label mono-label">Пароль</div>
        <div className="account-panel__content">
          <h2 id="password-settings-title">Изменить пароль</h2>
          <form className="settings-form" onSubmit={handlePassword}>
            <label><span>Текущий пароль</span><input name="currentPassword" type="password" autoComplete="current-password" minLength={8} required /></label>
            <label><span>Новый пароль</span><input name="newPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
            <label><span>Повторите новый пароль</span><input name="passwordConfirmation" type="password" autoComplete="new-password" minLength={8} required /></label>
            <button type="submit" disabled={passwordState.submitting}>{passwordState.submitting ? 'Сохраняем…' : 'Изменить пароль'}</button>
            {passwordState.message && <p className="settings-form__message" data-error={passwordState.error} role="status">{passwordState.message}</p>}
          </form>
        </div>
      </section>
    </AccountLayout>
  )
}

export function MyEventsPage() {
  const { user, loading } = useAuth()
  const registrations = useMyRegistrations(Boolean(user))
  const [section, setSection] = useState<'upcoming' | 'history'>('upcoming')
  const [now] = useState(() => Date.now())
  if (loading) return null
  if (!user) return <Navigate to="/login?returnTo=/my-events" replace />

  const allRegistrations = registrations.data ?? []
  const visibleRegistrations = allRegistrations.filter((item) => section === 'history'
    ? new Date(item.event.endsAt).getTime() < now || ['ATTENDED', 'NO_SHOW', 'REJECTED', 'CANCELLED'].includes(item.status)
    : new Date(item.event.endsAt).getTime() >= now && !['REJECTED', 'CANCELLED', 'NO_SHOW'].includes(item.status))

  function downloadCalendar() {
    const events = allRegistrations.filter((item) => ['CONFIRMED', 'ATTENDED'].includes(item.status))
    const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CampusEvents//RU', ...events.flatMap((item) => [
      'BEGIN:VEVENT', `UID:${item.id}@campusevents`, `DTSTART:${stamp(item.event.startsAt)}`, `DTEND:${stamp(item.event.endsAt)}`,
      `SUMMARY:${item.event.title.replace(/[,;]/g, '\\$&')}`, `LOCATION:${item.event.location.replace(/[,;]/g, '\\$&')}`, 'END:VEVENT',
    ]), 'END:VCALENDAR'].join('\r\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'campus-events.ics'; link.click(); URL.revokeObjectURL(url)
  }

  return (
    <AccountLayout index="03" title="Мои события" animated>
      <section className="my-events-panel" aria-labelledby="my-events-heading">
        <div className="my-events-panel__summary">
          <span className="mono-label">Регистрации</span>
          <strong>{visibleRegistrations.length}</strong>
          <p>Предстоящие события и история посещений</p>
          <button type="button" onClick={downloadCalendar} disabled={allRegistrations.length === 0}>Скачать .ICS</button>
          <div className="my-events-tabs"><button type="button" data-active={section === 'upcoming'} onClick={() => setSection('upcoming')}>Предстоящие</button><button type="button" data-active={section === 'history'} onClick={() => setSection('history')}>История</button></div>
        </div>
        {registrations.isLoading ? (
          <div className="my-events-panel__empty"><span className="mono-label">Личный календарь</span><h2 id="my-events-heading">Загружаем события…</h2></div>
        ) : registrations.isError ? (
          <div className="my-events-panel__empty"><span className="mono-label">Ошибка</span><h2 id="my-events-heading">Не удалось загрузить события</h2><p>Обновите страницу или попробуйте немного позже.</p></div>
        ) : visibleRegistrations.length > 0 ? (
          <div className="my-events-panel__list" aria-labelledby="my-events-heading">
            <div className="my-events-panel__list-heading"><span className="mono-label">Личный календарь</span><h2 id="my-events-heading">{section === 'upcoming' ? 'Предстоящие события' : 'История участия'}</h2></div>
            {visibleRegistrations.map((registration) => <MyEventRow registration={registration} key={registration.id} />)}
          </div>
        ) : (
          <div className="my-events-panel__empty">
            <span className="mono-label">Личный календарь</span>
            <h2 id="my-events-heading">{section === 'upcoming' ? 'Здесь пока пусто' : 'История пока пуста'}</h2>
            <p>{section === 'upcoming' ? 'После регистрации на событие оно появится здесь вместе со временем, местом и статусом участия.' : 'Завершённые события и решения по заявкам появятся в этом разделе.'}</p>
            {section === 'upcoming' && <Link to="/events">Перейти в афишу ↗</Link>}
          </div>
        )}
      </section>
    </AccountLayout>
  )
}

const registrationStatus: Record<MyRegistration['status'], string> = {
  PENDING: 'Заявка на рассмотрении', CONFIRMED: 'Участие подтверждено', WAITLISTED: 'Лист ожидания',
  REJECTED: 'Заявка отклонена', CANCELLED: 'Регистрация отменена', ATTENDED: 'Посещено', NO_SHOW: 'Не посещено',
}

function QrTicket({ token, title }: { token: string; title: string }) {
  const [source, setSource] = useState('')
  useEffect(() => { void QRCode.toDataURL(token, { width: 240, margin: 1, errorCorrectionLevel: 'M' }).then(setSource) }, [token])
  return <div className="qr-ticket"><span className="mono-label">QR-подтверждение входа</span>{source && <img src={source} alt={`QR-код для входа на ${title}`} />}<div className="qr-ticket__code"><span>Код билета</span><code>{token}</code></div><small>Покажите этот код организатору на входе.</small></div>
}

function MyEventRow({ registration }: { registration: MyRegistration }) {
  const start = new Date(registration.event.startsAt)
  return (
    <article className="my-event-row">
      <time dateTime={registration.event.startsAt}>
        <strong>{String(start.getDate()).padStart(2, '0')}</strong>
        <span>{new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(start).replace('.', '')}</span>
      </time>
      <div>
        <span className={`my-event-row__status my-event-row__status--${registration.status.toLowerCase()}`}>{registrationStatus[registration.status]}</span>
        <h3><Link to={`/events/${registration.event.slug}`}>{registration.event.title}</Link></h3>
        <p>{new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(start)} · {registration.event.location}</p>
        {registration.checkedInAt && <small>Вход подтверждён {new Date(registration.checkedInAt).toLocaleString('ru-RU')}</small>}
      </div>
      {registration.status === 'CONFIRMED' && registration.qrToken ? <QrTicket token={registration.qrToken} title={registration.event.title} /> : <Link to={`/events/${registration.event.slug}`} aria-label="Открыть событие">↗</Link>}
    </article>
  )
}

export function NotificationsPage() {
  const { user, loading } = useAuth()
  const notifications = useNotifications(Boolean(user))
  const read = useReadNotification()
  if (loading) return null
  if (!user) return <Navigate to="/login?returnTo=/notifications" replace />
  return <AccountLayout index="04" title="Уведомления" animated>
    <section className="notifications-panel">
      <div className="my-events-panel__list-heading"><span className="mono-label">Обновления / {notifications.data?.length ?? 0}</span><h2>Важное о ваших событиях</h2></div>
      {notifications.isLoading ? <p>Загружаем…</p> : notifications.data?.length ? notifications.data.map((item) => <article className="notification-card" data-read={Boolean(item.readAt)} key={item.id}>
        <div><span className="mono-label">{new Date(item.createdAt).toLocaleString('ru-RU')}</span><h3>{item.title}</h3><p>{item.message}</p></div>
        <div>{item.eventSlug && <Link to={`/events/${item.eventSlug}`}>Открыть событие ↗</Link>}{!item.readAt && <button type="button" onClick={() => read.mutate(item.id)}>Прочитано</button>}</div>
      </article>) : <p>Новых уведомлений пока нет.</p>}
    </section>
  </AccountLayout>
}
