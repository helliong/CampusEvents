import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'

type AuthLayoutProps = {
  children: ReactNode
  index: string
  title: string
  intro: string
  variant?: 'login' | 'register'
}

type LoginErrors = Partial<Record<'email' | 'password', string>>
type RegisterErrors = Partial<Record<'firstName' | 'lastName' | 'email' | 'password' | 'passwordConfirmation' | 'consent', string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function focusFirstInvalidField(form: HTMLFormElement, errors: Record<string, string | undefined>) {
  const firstInvalidName = Object.keys(errors).find((name) => errors[name])
  if (!firstInvalidName) return
  form.querySelector<HTMLElement>(`[name="${firstInvalidName}"]`)?.focus()
}

function AuthLayout({ children, index, title, intro, variant = 'login' }: AuthLayoutProps) {
  return (
    <main className={`auth-page auth-page--${variant}`}>
      <Header />
      <section className="auth-page__layout">
        <div className="auth-page__intro">
          <span className="auth-page__index">Аккаунт / {index}</span>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        {children}
      </section>
      <Footer />
    </main>
  )
}

export function LoginPage() {
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<LoginErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  function clearError(field: keyof LoginErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const nextErrors: LoginErrors = {}

    if (!email) nextErrors.email = 'Введите университетскую почту.'
    else if (!emailPattern.test(email)) nextErrors.email = 'Проверьте формат адреса электронной почты.'

    if (!password) nextErrors.password = 'Введите пароль.'
    else if (password.length < 8) nextErrors.password = 'Пароль должен содержать не менее 8 символов.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setMessage('Проверьте выделенные поля.')
      focusFirstInvalidField(form, nextErrors)
      return
    }

    setSubmitting(true)
    try {
      await login(email, password)
      const requestedPath = searchParams.get('returnTo')
      const returnTo = requestedPath?.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/'
      navigate(returnTo, { replace: true })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось войти. Попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout index="01" title="С возвращением" intro="Войдите, чтобы управлять регистрациями, хранить билеты и не пропускать изменения в программе.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form__heading">
          <span>Вход в CampusEvents</span>
          <span>Обязательные поля *</span>
        </div>

        <label className="auth-field">
          <span>Университетская почта *</span>
          <input name="email" type="email" autoComplete="email" placeholder="student@campus.ru" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'login-email-error' : undefined} onInput={() => clearError('email')} required />
          {errors.email && <small id="login-email-error">{errors.email}</small>}
        </label>

        <label className="auth-field">
          <span>Пароль *</span>
          <input name="password" type="password" autoComplete="current-password" placeholder="Не менее 8 символов" minLength={8} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'login-password-error' : undefined} onInput={() => clearError('password')} required />
          {errors.password && <small id="login-password-error">{errors.password}</small>}
        </label>

        <div className="auth-form__options">
          <label className="auth-checkbox"><input type="checkbox" name="remember" /><span>Запомнить меня</span></label>
          <a href="mailto:support@campus.ru?subject=Восстановление пароля">Забыли пароль?</a>
        </div>

        <button className="auth-form__submit" type="submit" disabled={submitting}>{submitting ? 'Входим…' : 'Войти ↗'}</button>
        {message && <p className={Object.keys(errors).length > 0 ? 'auth-form__message auth-form__message--error' : 'auth-form__message'} role="status">{message}</p>}
        <p className="auth-form__switch">Впервые здесь? <Link to="/register">Создать аккаунт</Link></p>
      </form>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  function clearError(field: keyof RegisterErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const firstName = String(data.get('firstName') ?? '').trim()
    const lastName = String(data.get('lastName') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const passwordConfirmation = String(data.get('passwordConfirmation') ?? '')
    const nextErrors: RegisterErrors = {}

    if (firstName.length < 2) nextErrors.firstName = 'Введите имя — минимум 2 символа.'
    if (lastName.length < 2) nextErrors.lastName = 'Введите фамилию — минимум 2 символа.'

    if (!email) nextErrors.email = 'Введите университетскую почту.'
    else if (!emailPattern.test(email)) nextErrors.email = 'Проверьте формат адреса электронной почты.'

    if (password.length < 8) nextErrors.password = 'Нужно не менее 8 символов.'
    else if (!/[a-zа-яё]/u.test(password) || !/[A-ZА-ЯЁ]/u.test(password) || !/\d/u.test(password)) {
      nextErrors.password = 'Добавьте строчную и заглавную буквы, а также цифру.'
    }

    if (!passwordConfirmation) nextErrors.passwordConfirmation = 'Повторите пароль.'
    else if (password !== passwordConfirmation) nextErrors.passwordConfirmation = 'Пароли не совпадают.'

    if (data.get('consent') !== 'on') nextErrors.consent = 'Необходимо принять условия и политику.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setMessage('Проверьте выделенные поля.')
      focusFirstInvalidField(form, nextErrors)
      return
    }

    setSubmitting(true)
    try {
      await register(firstName, lastName, email, password)
      navigate('/', { replace: true })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось создать аккаунт. Попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout index="02" title="Присоединяйтесь" intro="Один аккаунт для регистрации на события, QR-билетов, календаря и истории посещений." variant="register">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form__heading">
          <span>Новый участник</span>
          <span>Обязательные поля *</span>
        </div>

        <div className="auth-form__row">
          <label className="auth-field">
            <span>Имя *</span>
            <input name="firstName" type="text" autoComplete="given-name" placeholder="Анна" minLength={2} aria-invalid={Boolean(errors.firstName)} aria-describedby={errors.firstName ? 'first-name-error' : undefined} onInput={() => clearError('firstName')} required />
            {errors.firstName && <small id="first-name-error">{errors.firstName}</small>}
          </label>
          <label className="auth-field">
            <span>Фамилия *</span>
            <input name="lastName" type="text" autoComplete="family-name" placeholder="Иванова" minLength={2} aria-invalid={Boolean(errors.lastName)} aria-describedby={errors.lastName ? 'last-name-error' : undefined} onInput={() => clearError('lastName')} required />
            {errors.lastName && <small id="last-name-error">{errors.lastName}</small>}
          </label>
        </div>

        <label className="auth-field">
          <span>Университетская почта *</span>
          <input name="email" type="email" autoComplete="email" placeholder="student@campus.ru" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'register-email-error' : undefined} onInput={() => clearError('email')} required />
          {errors.email && <small id="register-email-error">{errors.email}</small>}
        </label>

        <div className="auth-form__row">
          <label className="auth-field">
            <span>Пароль *</span>
            <input name="password" type="password" autoComplete="new-password" placeholder="От 8 символов" minLength={8} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'register-password-error' : undefined} onInput={() => clearError('password')} required />
            {errors.password && <small id="register-password-error">{errors.password}</small>}
          </label>
          <label className="auth-field">
            <span>Повторите пароль *</span>
            <input name="passwordConfirmation" type="password" autoComplete="new-password" placeholder="Ещё раз" minLength={8} aria-invalid={Boolean(errors.passwordConfirmation)} aria-describedby={errors.passwordConfirmation ? 'password-confirmation-error' : undefined} onInput={() => clearError('passwordConfirmation')} required />
            {errors.passwordConfirmation && <small id="password-confirmation-error">{errors.passwordConfirmation}</small>}
          </label>
        </div>

        <label className="auth-checkbox auth-checkbox--consent" data-invalid={Boolean(errors.consent)}>
          <input type="checkbox" name="consent" aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? 'consent-error' : undefined} onChange={() => clearError('consent')} required />
          <span>Я принимаю <Link to="/terms">условия использования</Link> и <Link to="/privacy">политику конфиденциальности</Link>.</span>
        </label>
        {errors.consent && <small className="auth-checkbox__error" id="consent-error">{errors.consent}</small>}

        <button className="auth-form__submit" type="submit" disabled={submitting}>{submitting ? 'Создаём…' : 'Создать аккаунт ↗'}</button>
        {message && <p className={Object.keys(errors).length > 0 ? 'auth-form__message auth-form__message--error' : 'auth-form__message'} role="status">{message}</p>}
        <p className="auth-form__switch">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
      </form>
    </AuthLayout>
  )
}
