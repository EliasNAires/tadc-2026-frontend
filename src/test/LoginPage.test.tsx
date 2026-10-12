import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/auth/AuthProvider'
import { loginRequest } from '@/lib/api'
import { LoginPage } from '@/pages/LoginPage'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    loginRequest: vi.fn(),
  }
})

vi.mock('@/auth/AuthProvider', () => ({
  useAuth: vi.fn(),
}))

const loginRequestMock = vi.mocked(loginRequest)
const useAuthMock = vi.mocked(useAuth)
const mockLogin = vi.fn()

function renderLoginPage(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<div data-testid="home-page">Inicio</div>} />
        <Route
          path="/me/activities"
          element={<div data-testid="my-activities">Mis actividades</div>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthMock.mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      login: mockLogin,
      logout: vi.fn(),
    })
  })

  it('redirige a inicio si el usuario ya está autenticado', () => {
    useAuthMock.mockReturnValue({
      user: { id: 'user-1', email: 'test@plancast.com', username: 'test', role: 'USER' },
      token: 'jwt-token-123',
      isAuthenticated: true,
      isAdmin: false,
      login: mockLogin,
      logout: vi.fn(),
    })

    renderLoginPage()

    expect(screen.getByTestId('home-page')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Ingresar' })).not.toBeInTheDocument()
  })

  it('renderiza el formulario de login con campos requeridos', () => {
    renderLoginPage()

    expect(screen.getByRole('heading', { name: 'Ingresar' })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^contraseña$/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeInTheDocument()
  })

  it('permite alternar la visibilidad de la contraseña', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    const passwordInput = screen.getByLabelText(/^contraseña$/i)
    expect(passwordInput).toHaveAttribute('type', 'password')

    const toggleBtn = screen.getByRole('button', { name: /mostrar contraseña/i })
    await user.click(toggleBtn)

    expect(passwordInput).toHaveAttribute('type', 'text')

    const hideBtn = screen.getByRole('button', { name: /ocultar contraseña/i })
    await user.click(hideBtn)

    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('inicia sesión exitosamente y normaliza el email', async () => {
    const user = userEvent.setup()
    loginRequestMock.mockResolvedValue({
      token: 'jwt-token-123',
      tokenType: 'Bearer',
      user: {
        id: 'user-1',
        email: 'test@plancast.com',
        username: 'test',
        role: 'USER',
      },
    })

    renderLoginPage('/login?redirect=/me/activities')

    await user.type(screen.getByLabelText(/email/i), '  TeSt@PlanCast.COM  ')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')

    const submitBtn = screen.getByRole('button', { name: 'Ingresar' })
    await user.click(submitBtn)

    expect(loginRequestMock).toHaveBeenCalledWith('test@plancast.com', 'secreto123')
    expect(mockLogin).toHaveBeenCalledWith(
      'jwt-token-123',
      expect.objectContaining({
        id: 'user-1',
        email: 'test@plancast.com',
      }),
    )

    expect(await screen.findByTestId('my-activities')).toBeInTheDocument()
  })

  it('marca email y contraseña como obligatorios sin llamar a la API', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Ingresá tu email.')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu contraseña.')).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true')
    expect(loginRequestMock).not.toHaveBeenCalled()
  })

  it('muestra mensaje de error si las credenciales son inválidas', async () => {
    const user = userEvent.setup()
    loginRequestMock.mockRejectedValue(new Error('Credenciales incorrectas'))

    renderLoginPage()

    await user.type(screen.getByLabelText(/email/i), 'wrong@example.com')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'wrongpass')

    const submitBtn = screen.getByRole('button', { name: 'Ingresar' })
    await user.click(submitBtn)

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales incorrectas')
    expect(mockLogin).not.toHaveBeenCalled()
  })
})
