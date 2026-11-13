import { useEffect, useState } from 'react'

const storageKey = 'campus-events-cookie-consent'

type Consent = 'accepted' | 'declined' | null

export function CookieConsent() {
  const [consent, setConsent] = useState<Consent>(() => {
    const savedValue = window.localStorage.getItem(storageKey)
    return savedValue === 'accepted' || savedValue === 'declined' ? savedValue : null
  })

  useEffect(() => {
    const openSettings = () => setConsent(null)
    window.addEventListener('campus:open-cookies', openSettings)
    return () => window.removeEventListener('campus:open-cookies', openSettings)
  }, [])

  function saveConsent(value: Exclude<Consent, null>) {
    window.localStorage.setItem(storageKey, value)
    setConsent(value)
  }

  if (consent !== null) return null

  return (
    <div className="cookie-consent" role="presentation">
      <section className="cookie-consent__dialog" role="dialog" aria-modal="true" aria-labelledby="cookie-title" aria-describedby="cookie-description">
        <span className="cookie-consent__index">Cookies / 01</span>
        <h2 id="cookie-title">Сохраним ваш выбор?</h2>
        <p id="cookie-description">Мы используем необходимые cookies для работы сервиса и аналитические — чтобы понимать, какие события интересны кампусу.</p>
        <div className="cookie-consent__actions">
          <button className="cookie-consent__accept" type="button" onClick={() => saveConsent('accepted')}>Принять</button>
          <button className="cookie-consent__decline" type="button" onClick={() => saveConsent('declined')}>Только необходимые</button>
        </div>
      </section>
    </div>
  )
}
