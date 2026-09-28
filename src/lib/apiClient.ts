import { httpClients } from '@/lib/httpClientFactory'
import type { UserResponse } from '@/lib/types'

const TOKEN_KEY = 'plancast.jwt'
const USER_KEY = 'plancast.user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

/**
 * ADR-040 dejó el JWT con solo `sub`, `role` e `iat`: el `username` y el `email` ya no
 * viajan en el token, así que el perfil que devuelve el login/signup se guarda aparte
 * para que el header siga mostrando el usuario después de recargar la página.
 */
export function getStoredUser(): UserResponse | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as UserResponse
  } catch {
    return null
  }
}

export function setStoredUser(user: UserResponse): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearStoredUser(): void {
  localStorage.removeItem(USER_KEY)
}

/** Empty = same origin (Nginx / Vite proxy). Optional: http://localhost:8080 */
const baseURL = import.meta.env.VITE_API_BASE_URL ?? ''

export const apiClient = httpClients.createAxios({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearStoredToken()
      clearStoredUser()
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)
