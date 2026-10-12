import { screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/auth/AuthProvider'
import { Header } from '@/components/layout/Header'
import type { Role } from '@/lib/types'
import { renderWithProviders } from '@/test/renderWithProviders'

// El header sólo consume `unreadCount` del contexto de notificaciones (F-014);
// se reemplaza por un stub para que estos tests no dependan de la API.
vi.mock('@/context/NotificationContext', () => ({
  useNotification: () => ({ unreadCount: 0 }),
}))

function signIn(role: Role) {
  localStorage.setItem('plancast.jwt', 'token-de-prueba')
  localStorage.setItem(
    'plancast.user',
    JSON.stringify({ id: 'u-1', username: 'ana', email: 'ana@example.com', role }),
  )
}

function renderHeader() {
  return renderWithProviders(
    <MemoryRouter>
      <AuthProvider>
        <Header />
      </AuthProvider>
    </MemoryRouter>,
  )
}

/**
 * F-010 — criterio «Header oculta enlace Admin si el `role` del JWT no es `ADMIN`»
 * y navegación visible sólo con sesión.
 */
describe('Header', () => {
  it('oculta el enlace Admin a un usuario con rol USER', () => {
    signIn('USER')
    renderHeader()

    expect(screen.getByRole('link', { name: 'Explorar' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('muestra el enlace Admin a un usuario con rol ADMIN', () => {
    signIn('ADMIN')
    renderHeader()

    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
  })

  it('sin sesión no muestra el menú y ofrece ingresar', () => {
    renderHeader()

    expect(screen.queryByRole('link', { name: 'Explorar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Mis Actividades' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeInTheDocument()
  })
})
