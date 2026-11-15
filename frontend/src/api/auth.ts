export type AuthUser = {
  id: string
  email: string
  displayName: string
  role: string
}

export type AuthResponse = {
  accessToken: string
  accessExpiresAt: string
  user: AuthUser
}

export type ApiError = {
  code: string
  message: string
  status?: number
  retryAt?: string
  fields?: Record<string, string>
}

let accessToken: string | null = null
let refreshPromise: Promise<AuthResponse> | null = null

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init.headers },
  })

  if (!response.ok) {
    const fallback: ApiError = { code: 'REQUEST_FAILED', message: 'Не удалось выполнить запрос.' }
    const body = await response.json().catch(() => fallback)
    throw Object.assign(new Error(body.message ?? fallback.message), body, { status: response.status })
  }

  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

function rememberTokens(response: AuthResponse) {
  accessToken = response.accessToken
  return response
}

export async function login(email: string, password: string) {
  return rememberTokens(await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }))
}

export async function register(firstName: string, lastName: string, email: string, password: string) {
  return rememberTokens(await request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ firstName, lastName, email, password }),
  }))
}

export async function changeEmail(currentPassword: string, newEmail: string) {
  return rememberTokens(await apiFetch<AuthResponse>('/api/auth/change-email', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newEmail }),
  }))
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return rememberTokens(await apiFetch<AuthResponse>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  }))
}

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = request<AuthResponse>('/api/auth/refresh', { method: 'POST' })
      .then(rememberTokens)
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

export async function logout() {
  try {
    await request<void>('/api/auth/logout', {
      method: 'POST',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    })
  } finally {
    accessToken = null
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!accessToken) await refreshSession()
  const withToken = () => request<T>(path, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${accessToken}` },
  })
  try {
    return await withToken()
  } catch (error) {
    if ((error as ApiError).status !== 401) throw error
    await refreshSession()
    return withToken()
  }
}
