import { useSyncExternalStore } from 'react'

const avatarEventName = 'campus-events-avatar-change'

function avatarKey(userId: string) {
  return `campus-events-avatar:${userId}`
}

export function useAvatar(userId?: string) {
  const key = userId ? avatarKey(userId) : null
  const avatar = useSyncExternalStore(
    (notify) => {
      const handleChange = ((event: CustomEvent<{ key: string }>) => {
        if (event.detail.key === key) notify()
      }) as EventListener
      const handleStorage = (event: StorageEvent) => {
        if (event.key === key) notify()
      }
      window.addEventListener(avatarEventName, handleChange)
      window.addEventListener('storage', handleStorage)
      return () => {
        window.removeEventListener(avatarEventName, handleChange)
        window.removeEventListener('storage', handleStorage)
      }
    },
    () => key ? window.localStorage.getItem(key) : null,
    () => null,
  )

  function setAvatar(value: string | null) {
    if (!key) return
    if (value) window.localStorage.setItem(key, value)
    else window.localStorage.removeItem(key)
    window.dispatchEvent(new CustomEvent(avatarEventName, { detail: { key, value } }))
  }

  return { avatar, setAvatar }
}

export function userInitials(displayName: string) {
  return displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('ru')
}

export async function prepareAvatar(file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Выберите изображение.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Размер файла не должен превышать 5 МБ.')

  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Не удалось прочитать изображение.'))
    reader.readAsDataURL(file)
  })

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve(element)
    element.onerror = () => reject(new Error('Не удалось открыть изображение.'))
    element.src = source
  })

  const outputSize = 256
  const canvas = document.createElement('canvas')
  canvas.width = outputSize
  canvas.height = outputSize
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Браузер не поддерживает обработку изображения.')

  const scale = Math.max(outputSize / image.naturalWidth, outputSize / image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  context.drawImage(image, (outputSize - width) / 2, (outputSize - height) / 2, width, height)
  return canvas.toDataURL('image/jpeg', 0.86)
}
