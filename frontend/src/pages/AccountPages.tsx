import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { AuthUser } from '../api/auth'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { prepareAvatar, useAvatar, userInitials } from '../auth/avatar'
import { useAuth } from '../auth/AuthContext'
import { useMyRegistrations } from '../api/registrations'
import type { MyRegistration } from '../api/registrations'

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
  if (loading) return null
  if (!user) return <Navigate to="/login?returnTo=/my-events" replace />

  const visibleRegistrations = (registrations.data ?? []).filter((item) =>
    !['REJECTED', 'CANCELLED'].includes(item.status),
  )

  return (
    <AccountLayout index="03" title="Мои события" animated>
      <section className="my-events-panel" aria-labelledby="my-events-heading">
        <div className="my-events-panel__summary">
          <span className="mono-label">Регистрации</span>
          <strong>{visibleRegistrations.length}</strong>
          <p>Активные заявки и подтверждённые участия</p>
        </div>
        {registrations.isLoading ? (
          <div className="my-events-panel__empty"><span className="mono-label">Личный календарь</span><h2 id="my-events-heading">Загружаем события…</h2></div>
        ) : registrations.isError ? (
          <div className="my-events-panel__empty"><span className="mono-label">Ошибка</span><h2 id="my-events-heading">Не удалось загрузить события</h2><p>Обновите страницу или попробуйте немного позже.</p></div>
        ) : visibleRegistrations.length > 0 ? (
          <div className="my-events-panel__list" aria-labelledby="my-events-heading">
            <div className="my-events-panel__list-heading"><span className="mono-label">Личный календарь</span><h2 id="my-events-heading">Ваши регистрации</h2></div>
            {visibleRegistrations.map((registration) => <MyEventRow registration={registration} key={registration.id} />)}
          </div>
        ) : (
          <div className="my-events-panel__empty">
            <span className="mono-label">Личный календарь</span>
            <h2 id="my-events-heading">Здесь пока пусто</h2>
            <p>После регистрации на событие оно появится здесь вместе со временем, местом и статусом участия.</p>
            <Link to="/events">Перейти в афишу ↗</Link>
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

function MyEventRow({ registration }: { registration: MyRegistration }) {
  const start = new Date(registration.event.startsAt)
  return (
    <Link className="my-event-row" to={`/events/${registration.event.slug}`}>
      <time dateTime={registration.event.startsAt}>
        <strong>{String(start.getDate()).padStart(2, '0')}</strong>
        <span>{new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(start).replace('.', '')}</span>
      </time>
      <div>
        <span className={`my-event-row__status my-event-row__status--${registration.status.toLowerCase()}`}>{registrationStatus[registration.status]}</span>
        <h3>{registration.event.title}</h3>
        <p>{new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(start)} · {registration.event.location}</p>
      </div>
      <span aria-hidden="true">↗</span>
    </Link>
  )
}
