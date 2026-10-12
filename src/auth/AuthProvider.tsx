import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  clearStoredToken,
  clearStoredUser,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
} from '@/lib/apiClient'
import type { Role, UserResponse } from '@/lib/types'

export type AuthUser = UserResponse

type AuthContextValue = {
  token: string | null
  user: AuthUser | null
  isAuthenticated: boolean
  isAdmin: boolean
  login: (token: string, user?: AuthUser | null) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Fallback cuando hay token pero no perfil guardado. El JWT solo trae `sub`, `role` e `iat`
 * (ADR-040), así que el username y el email no se pueden recuperar desde el token.
 */
function decodeUser(token: string): AuthUser | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      sub?: string
      role?: string
    }
    if (typeof json.sub !== 'string') return null
    return {
      id: json.sub,
      username: 'usuario',
      email: '',
      role: json.role === 'ADMIN' ? 'ADMIN' : ('USER' satisfies Role),
    }
  } catch {
    return null
  }
}

function restoreUser(token: string | null): AuthUser | null {
  if (!token) return null
  return getStoredUser() ?? decodeUser(token)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<AuthUser | null>(() => restoreUser(getStoredToken()))
  const queryClient = useQueryClient()

  // La caché es por usuario: sin limpiarla, el siguiente vería datos del anterior.
  const login = useCallback(
    (nextToken: string, nextUser?: AuthUser | null) => {
      queryClient.clear()
      setStoredToken(nextToken)
      setToken(nextToken)
      const resolved = nextUser ?? decodeUser(nextToken)
      if (resolved) {
        setStoredUser(resolved)
      } else {
        clearStoredUser()
      }
      setUser(resolved)
    },
    [queryClient],
  )

  const logout = useCallback(() => {
    queryClient.clear()
    clearStoredToken()
    clearStoredUser()
    setToken(null)
    setUser(null)
  }, [queryClient])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isAdmin: user?.role === 'ADMIN',
      login,
      logout,
    }),
    [token, user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
