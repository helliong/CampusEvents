import { useCallback, useEffect, useRef, useState } from 'react'
import type { IScannerControls } from '@zxing/browser'
import { useCheckIn } from '../api/admin'

function cameraErrorMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') return 'Разрешите доступ к камере в настройках браузера.'
    if (error.name === 'NotFoundError') return 'На устройстве не найдена камера.'
    if (error.name === 'NotReadableError') return 'Камера занята другим приложением.'
  }
  return 'Не удалось запустить камеру. Проверьте разрешения браузера.'
}

function QrCamera({ onDetected, onError }: { onDetected: (token: string) => void; onError: (message: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let controls: IScannerControls | undefined
    let active = true

    async function startScanner() {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser')
        if (!active) return
        const reader = new BrowserQRCodeReader()
        controls = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: 'environment' } } },
          videoRef.current ?? undefined,
          (result, _error, callbackControls) => {
            if (!active || !result) return
            active = false
            callbackControls.stop()
            onDetected(result.getText())
          },
        )
        if (!active) controls.stop()
      } catch (error: unknown) {
        if (!active) return
        active = false
        onError(cameraErrorMessage(error))
      }
    }

    void startScanner()

    return () => {
      active = false
      controls?.stop()
    }
  }, [onDetected, onError])

  return (
    <div className="admin-check-in__camera">
      <video ref={videoRef} muted playsInline aria-label="Изображение с камеры для сканирования QR-кода" />
      <span aria-hidden="true" />
      <p>Наведите камеру на QR-код билета</p>
    </div>
  )
}

export function AdminQrCheckIn() {
  const checkIn = useCheckIn()
  const checkInToken = checkIn.mutate
  const [token, setToken] = useState('')
  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState('')

  const submitToken = useCallback((value: string) => {
    const normalizedToken = value.trim()
    if (!normalizedToken) return
    setToken(normalizedToken)
    setScanning(false)
    checkInToken(normalizedToken)
  }, [checkInToken])

  const handleCameraError = useCallback((message: string) => {
    setCameraError(message)
    setScanning(false)
  }, [])

  function toggleScanner() {
    checkIn.reset()
    setCameraError('')
    setScanning((current) => !current)
  }

  return (
    <form className="admin-check-in" onSubmit={(submitEvent) => { submitEvent.preventDefault(); submitToken(token) }}>
      <span className="mono-label">Контроль входа</span>
      <h3>Сканирование QR</h3>

      {scanning && <QrCamera onDetected={submitToken} onError={handleCameraError} />}

      <div className="admin-check-in__manual">
        <input
          name="token"
          required
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="QR-код или токен"
          aria-label="Токен билета"
        />
        <button type="submit" disabled={checkIn.isPending}>Подтвердить вход</button>
      </div>

      <button className="admin-check-in__camera-button" type="button" disabled={checkIn.isPending} onClick={toggleScanner}>
        {scanning ? 'Закрыть камеру' : 'Сканировать камерой'}
      </button>

      {cameraError && <p data-error>{cameraError}</p>}
      {checkIn.isPending && <p aria-live="polite">Проверяем билет…</p>}
      {checkIn.isSuccess && <p aria-live="polite">Вход подтверждён: {checkIn.data.displayName}</p>}
      {checkIn.isError && <p data-error aria-live="polite">{checkIn.error.message}</p>}
    </form>
  )
}
