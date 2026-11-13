import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'

type AuthLayoutProps = {
  children: ReactNode
  index: string
  title: string
  intro: string
}

function AuthLayout({ children, index, title, intro }: AuthLayoutProps) {
  return (
    <main className="auth-page">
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('Форма готова. Подключим авторизацию на следующем этапе.')
  }

  return (
    <AuthLayout index="01" title="С возвращением" intro="Войдите, чтобы управлять регистрациями, хранить билеты и не пропускать изменения в программе.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form__heading">
          <span>Вход в CampusEvents</span>
          <span>Обязательные поля *</span>
        </div>

        <label className="auth-field">
          <span>Университетская почта *</span>
          <input name="email" type="email" autoComplete="email" placeholder="student@campus.ru" required />
        </label>

        <label className="auth-field">
          <span>Пароль *</span>
          <input name="password" type="password" autoComplete="current-password" placeholder="Не менее 8 символов" minLength={8} required />
        </label>

        <div className="auth-form__options">
          <label className="auth-checkbox"><input type="checkbox" name="remember" /><span>Запомнить меня</span></label>
          <a href="mailto:support@campus.ru?subject=Восстановление пароля">Забыли пароль?</a>
        </div>

        <button className="auth-form__submit" type="submit">Войти ↗</button>
        {message && <p className="auth-form__message" role="status">{message}</p>}
        <p className="auth-form__switch">Впервые здесь? <Link to="/register">Создать аккаунт</Link></p>
      </form>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const [message, setMessage] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    if (form.get('password') !== form.get('passwordConfirmation')) {
      setMessage('Пароли не совпадают. Проверьте оба поля.')
      return
    }

    setMessage('Форма готова. Подключим создание аккаунта на следующем этапе.')
  }

  return (
    <AuthLayout index="02" title="Присоединяйтесь" intro="Один аккаунт для регистрации на события, QR-билетов, календаря и истории посещений.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form__heading">
          <span>Новый участник</span>
          <span>Обязательные поля *</span>
        </div>

        <div className="auth-form__row">
          <label className="auth-field">
            <span>Имя *</span>
            <input name="firstName" type="text" autoComplete="given-name" placeholder="Анна" required />
          </label>
          <label className="auth-field">
            <span>Фамилия *</span>
            <input name="lastName" type="text" autoComplete="family-name" placeholder="Иванова" required />
          </label>
        </div>

        <label className="auth-field">
          <span>Университетская почта *</span>
          <input name="email" type="email" autoComplete="email" placeholder="student@campus.ru" required />
        </label>

        <div className="auth-form__row">
          <label className="auth-field">
            <span>Пароль *</span>
            <input name="password" type="password" autoComplete="new-password" placeholder="От 8 символов" minLength={8} required />
          </label>
          <label className="auth-field">
            <span>Повторите пароль *</span>
            <input name="passwordConfirmation" type="password" autoComplete="new-password" placeholder="Ещё раз" minLength={8} required />
          </label>
        </div>

        <label className="auth-checkbox auth-checkbox--consent">
          <input type="checkbox" name="consent" required />
          <span>Я принимаю <Link to="/terms">условия использования</Link> и <Link to="/privacy">политику конфиденциальности</Link>.</span>
        </label>

        <button className="auth-form__submit" type="submit">Создать аккаунт ↗</button>
        {message && <p className="auth-form__message" role="status">{message}</p>}
        <p className="auth-form__switch">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
      </form>
    </AuthLayout>
  )
}
