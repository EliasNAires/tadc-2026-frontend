import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'

/**
 * Guarda de rutas: exige sesión antes de renderizar la pantalla.
 *
 * <p>Sin esta guarda, una pantalla protegida se renderiza igual y el rebote llega recién
 * cuando la API responde 401 (interceptor de `apiClient`), que además recarga la página
 * entera con `window.location`. El usuario pierde lo que hubiera escrito —por ejemplo, el
 * formulario de crear actividad completo—.
 *
 * <p>Conserva el destino en `?redirect` para volver después del login, el mismo mecanismo
 * que ya usa la landing de invitación (`JoinActivityPage`).
 */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    const target = `${location.pathname}${location.search}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />
  }

  return <Outlet />
}
