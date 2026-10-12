import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/auth/AuthProvider'
import { signupRequest } from '@/lib/api'
import { RegisterPage } from '@/pages/RegisterPage'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    signupRequest: vi.fn(),
  }
})

vi.mock('@/auth/AuthProvider', () => ({
  useAuth: vi.fn(),
}))

const signupRequestMock = vi.mocked(signupRequest)
const useAuthMock = vi.mocked(useAuth)
const mockLogin = vi.fn()

const tokenResponse = {
  token: 'jwt-token-123',
  tokenType: 'Bearer',
  user: { id: 'user-1', email: 'ana@example.com', username: 'ana', role: 'USER' as const },
}

function renderRegisterPage(initialEntry = '/register') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<div data-testid="home-page">Inicio</div>} />
        <Route
          path="/me/activities"
          element={<div data-testid="my-activities">Mis actividades</div>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

function submitForm() {
  fireEvent.submit(screen.getByRole('button', { name: 'Registrarme' }).closest('form')!)
}

describe('RegisterPage', () => {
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
    signupRequestMock.mockResolvedValue(tokenResponse)
  })

  it('renderiza el formulario con email, contraseña y teléfono opcional', () => {
    renderRegisterPage()

    expect(screen.getByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeRequired()
    expect(screen.getByLabelText(/^contraseña$/i)).toBeRequired()
    expect(screen.getByLabelText(/teléfono/i)).not.toBeRequired()
    expect(screen.getByRole('button', { name: 'Registrarme' })).toBeInTheDocument()
  })

  it('anticipa el nombre visible derivado del email mientras se escribe', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    expect(
      screen.getByText('Tu nombre visible se arma con lo que va antes de la @.'),
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText(/email/i), 'Ana@Example.com')

    expect(screen.getByText(/Tu nombre visible va a ser .ana./)).toBeInTheDocument()
  })

  it('marca el email como inválido y muestra el hint de error mientras se escribe', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example')

    const hint = screen.getByText('Ingresá un email válido, por ejemplo vos@ejemplo.com')
    expect(hint).toHaveClass('text-destructive')
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true')
  })

  it('no registra si el email no tiene formato válido', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')
    submitForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ingresá un email válido, por ejemplo vos@ejemplo.com',
    )
    expect(signupRequestMock).not.toHaveBeenCalled()
  })

  it('exige al menos 3 caracteres en la contraseña', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'ab')
    submitForm()

    expect(
      await screen.findByText('La contraseña tiene que tener al menos 3 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^contraseña$/i)).toHaveAttribute('aria-invalid', 'true')
    expect(signupRequestMock).not.toHaveBeenCalled()
  })

  it('restringe el teléfono al formato internacional', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')
    await user.type(screen.getByLabelText(/teléfono/i), '1112345678')
    submitForm()

    expect(
      await screen.findByText('Usá el formato internacional, ej. +5491112345678'),
    ).toBeInTheDocument()
    expect(signupRequestMock).not.toHaveBeenCalled()
  })

  it('registra, inicia sesión y navega al redirect sin enviar teléfono si está vacío', async () => {
    const user = userEvent.setup()
    renderRegisterPage('/register?redirect=/me/activities')

    await user.type(screen.getByLabelText(/email/i), '  Ana@Example.COM  ')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')
    await user.click(screen.getByRole('button', { name: 'Registrarme' }))

    expect(signupRequestMock).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'secreto123',
    })
    expect(mockLogin).toHaveBeenCalledWith('jwt-token-123', tokenResponse.user)
    expect(await screen.findByTestId('my-activities')).toBeInTheDocument()
  })

  it('envía el teléfono recortado cuando se completa', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')
    await user.type(screen.getByLabelText(/teléfono/i), '+5491112345678')
    await user.click(screen.getByRole('button', { name: 'Registrarme' }))

    expect(signupRequestMock).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'secreto123',
      phone: '+5491112345678',
    })
    expect(await screen.findByTestId('home-page')).toBeInTheDocument()
  })

  it('muestra el error de la API y no inicia sesión si el registro falla', async () => {
    const user = userEvent.setup()
    signupRequestMock.mockRejectedValue(new Error('El email ya está registrado'))
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com')
    await user.type(screen.getByLabelText(/^contraseña$/i), 'secreto123')
    await user.click(screen.getByRole('button', { name: 'Registrarme' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El email ya está registrado')
    expect(mockLogin).not.toHaveBeenCalled()
  })

  it('el link a login conserva el redirect', () => {
    renderRegisterPage('/register?redirect=/me/activities')

    expect(screen.getByRole('link', { name: 'Ingresá' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fme%2Factivities',
    )
  })
})
