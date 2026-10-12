import { screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '@/auth/AuthProvider'
import { RequireAuth } from '@/auth/RequireAuth'
import { renderWithProviders } from '@/test/renderWithProviders'

/** Muestra el querystring para poder verificar el `?redirect`. */
function LoginStub() {
  const { search } = useLocation()
  return <div data-testid="login">login{search}</div>
}

function renderProtectedRoute() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/activities/new']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginStub />} />
          <Route element={<RequireAuth />}>
            <Route path="/activities/new" element={<div>formulario de actividad</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

/**
 * F-010 — guarda de rutas.
 *
 * Sin esta guarda la pantalla protegida se renderizaba igual y el rebote llegaba recién
 * con el 401 de la API, perdiendo lo que el usuario hubiera cargado.
 */
describe('RequireAuth', () => {
  it('sin sesión no renderiza la pantalla protegida y redirige al login', () => {
    renderProtectedRoute()

    expect(screen.queryByText('formulario de actividad')).not.toBeInTheDocument()
    expect(screen.getByTestId('login')).toBeInTheDocument()
  })

  it('conserva el destino en ?redirect para volver después del login', () => {
    renderProtectedRoute()

    expect(screen.getByTestId('login')).toHaveTextContent(
      `redirect=${encodeURIComponent('/activities/new')}`,
    )
  })

  it('con sesión renderiza la pantalla protegida', () => {
    localStorage.setItem('plancast.jwt', 'token-de-prueba')
    localStorage.setItem(
      'plancast.user',
      JSON.stringify({ id: 'u-1', username: 'ana', email: 'ana@example.com', role: 'USER' }),
    )

    renderProtectedRoute()

    expect(screen.getByText('formulario de actividad')).toBeInTheDocument()
    expect(screen.queryByTestId('login')).not.toBeInTheDocument()
  })
})
