import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from '@/pages/SettingsPage'

const getWeatherProviderPreference = vi.fn()
const updateWeatherProviderPreference = vi.fn()

vi.mock('@/lib/api', () => ({
  getWeatherProviderPreference: () => getWeatherProviderPreference(),
  updateWeatherProviderPreference: (provider: string) =>
    updateWeatherProviderPreference(provider),
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))

describe('SettingsPage (F-029)', () => {
  beforeEach(() => {
    getWeatherProviderPreference.mockReset()
    updateWeatherProviderPreference.mockReset()
  })

  it('muestra las dos opciones y marca la guardada', async () => {
    getWeatherProviderPreference.mockResolvedValue({ provider: 'CURRENT' })

    render(<SettingsPage />)

    const current = await screen.findByRole('radio', { name: /Proveedor actual/i })
    const legacy = screen.getByRole('radio', { name: /Proveedor legacy/i })
    expect(current).toHaveAttribute('aria-checked', 'true')
    expect(legacy).toHaveAttribute('aria-checked', 'false')
  })

  it('guarda la opción elegida', async () => {
    getWeatherProviderPreference.mockResolvedValue({ provider: 'CURRENT' })
    updateWeatherProviderPreference.mockResolvedValue({ provider: 'LEGACY' })

    render(<SettingsPage />)

    const legacy = await screen.findByRole('radio', { name: /Proveedor legacy/i })
    await userEvent.click(legacy)
    await userEvent.click(screen.getByRole('button', { name: /Guardar/i }))

    await waitFor(() => {
      expect(updateWeatherProviderPreference).toHaveBeenCalledWith('LEGACY')
    })
    expect(await screen.findByText(/Preferencia guardada/i)).toBeInTheDocument()
  })

  it('no habilita Guardar si no cambió nada', async () => {
    getWeatherProviderPreference.mockResolvedValue({ provider: 'LEGACY' })

    render(<SettingsPage />)

    const save = await screen.findByRole('button', { name: /Guardar/i })
    expect(save).toBeDisabled()
  })

  it('muestra el error si el guardado falla', async () => {
    getWeatherProviderPreference.mockResolvedValue({ provider: 'CURRENT' })
    updateWeatherProviderPreference.mockRejectedValue(new Error('boom'))

    render(<SettingsPage />)

    await userEvent.click(await screen.findByRole('radio', { name: /Proveedor legacy/i }))
    await userEvent.click(screen.getByRole('button', { name: /Guardar/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo guardar/i)
  })
})
