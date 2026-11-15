import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchActivities } from '@/lib/api'
import type { ActivitySummary, PageResponse } from '@/lib/types'
import { ExplorePage } from '@/pages/ExplorePage'
import { renderWithProviders } from '@/test/renderWithProviders'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return { ...actual, searchActivities: vi.fn() }
})

const searchMock = vi.mocked(searchActivities)

function activity(title: string): ActivitySummary {
  return {
    externalId: `id-${title}`,
    title,
    scheduledAt: '2026-10-10T18:00:00Z',
    locationName: 'Parque Centenario',
    status: 'CONFIRMADA',
    participantsCount: 3,
    maxParticipants: 10,
  }
}

function pageOf(titles: string[], total = titles.length): PageResponse<ActivitySummary> {
  return {
    items: titles.map(activity),
    page: 0,
    size: 20,
    total,
    totalElements: total,
    totalPages: Math.ceil(total / 20),
  }
}

function lastSearch() {
  return searchMock.mock.calls[searchMock.mock.calls.length - 1][0]
}

function renderPage() {
  return renderWithProviders(
    <MemoryRouter>
      <ExplorePage />
    </MemoryRouter>,
  )
}

function pill(name: string) {
  return screen.getByRole('button', { name })
}

/** Espera a que termine la búsqueda en curso (desaparece "Cargando…"). */
async function searchSettled() {
  await waitFor(() => expect(screen.queryByText('Cargando…')).not.toBeInTheDocument())
}

/**
 * F-006 — Casos de UI de `ExplorePage` (sección homónima de
 * docs/features/e1-buscar-actividades.md): cada acción sobre los filtros dispara
 * exactamente una búsqueda y una respuesta vieja no pisa a una nueva.
 */
describe('ExplorePage', () => {
  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque']))
  })

  it('Explorar_cargaInicial: una sola búsqueda sin filtros en la página 0', async () => {
    renderPage()

    expect(await screen.findByText('Asado en el parque')).toBeInTheDocument()
    expect(searchMock).toHaveBeenCalledTimes(1)
    expect(lastSearch()).toEqual({ type: '', location: '', date: '', page: 0, size: 20 })
  })

  it('Explorar_pillTipo: una búsqueda nueva con ese tipo y el pill queda seleccionado', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    await user.click(pill('Techada'))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toMatchObject({ type: 'TECHADA', page: 0 })
    expect(pill('Techada')).toHaveAttribute('aria-pressed', 'true')
    expect(pill('Todos')).toHaveAttribute('aria-pressed', 'false')
  })

  it('Explorar_cambioEnVuelo: cambiar de tipo aborta la búsqueda anterior que sigue pendiente', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')
    searchMock.mockImplementationOnce(() => new Promise(() => {}))

    await user.click(pill('Techada'))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    const pendingSignal = searchMock.mock.calls[1][2]
    expect(pendingSignal?.aborted).toBe(false)

    await user.click(pill('Mixta'))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))
    expect(lastSearch()).toMatchObject({ type: 'MIXTA' })
    await waitFor(() => expect(pendingSignal?.aborted).toBe(true))
  })

  it('Explorar_pillConBorrador: el pill aplica también lo escrito en ubicación', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    await user.type(screen.getByLabelText('Ubicación:'), 'Palermo')
    await user.click(pill('Techada'))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toEqual({
      type: 'TECHADA',
      location: 'Palermo',
      date: '',
      page: 0,
      size: 20,
    })
  })

  it('Explorar_ubicacionYFechaAlBuscar: se aplican recién al tocar Buscar', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    await user.type(screen.getByLabelText('Ubicación:'), 'Palermo')
    fireEvent.change(screen.getByLabelText('Fecha:'), { target: { value: '2026-10-10' } })
    expect(searchMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toEqual({
      type: '',
      location: 'Palermo',
      date: '2026-10-10',
      page: 0,
      size: 20,
    })
  })

  it('Explorar_enterBusca: Enter en ubicación dispara la búsqueda', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    await user.type(screen.getByLabelText('Ubicación:'), 'Palermo{Enter}')

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toMatchObject({ location: 'Palermo', page: 0 })
  })

  it('Explorar_limpiar: resetea ubicación, fecha y tipo con una sola búsqueda', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    await user.click(pill('Techada'))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    await user.type(screen.getByLabelText('Ubicación:'), 'Palermo')
    fireEvent.change(screen.getByLabelText('Fecha:'), { target: { value: '2026-10-10' } })

    await user.click(screen.getByRole('button', { name: 'Limpiar' }))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))
    expect(lastSearch()).toEqual({ type: '', location: '', date: '', page: 0, size: 20 })
    expect(screen.getByLabelText('Ubicación:')).toHaveValue('')
    expect(screen.getByLabelText('Fecha:')).toHaveValue('')
    expect(pill('Todos')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument()
  })

  it('Explorar_paginacion: Siguiente y Anterior buscan la página correspondiente', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 45))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toMatchObject({ page: 1 })

    await user.click(await screen.findByRole('button', { name: 'Anterior' }))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))
    expect(lastSearch()).toMatchObject({ page: 0 })
  })

  it('Explorar_cambioDeFiltroVuelveAPagina0: un pill desde la página 2 vuelve a la página 0', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 45))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    await searchSettled()

    await user.click(pill('Techada'))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))
    expect(lastSearch()).toMatchObject({ type: 'TECHADA', page: 0 })
  })

  it('Explorar_cambioDeFiltroVuelveAPagina0: Buscar desde la página 2 vuelve a la página 0', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 45))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    await searchSettled()

    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))
    expect(lastSearch()).toMatchObject({ page: 0 })
  })

  it('Explorar_paginacionNoTomaBorradores: Siguiente usa la ubicación aplicada, no el borrador', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 45))
    renderPage()
    await screen.findByRole('button', { name: 'Siguiente' })

    await user.type(screen.getByLabelText('Ubicación:'), 'Palermo')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(lastSearch()).toMatchObject({ location: '', page: 1 })
  })

  it('Explorar_paginacionLimites: sin paginación si el resultado entra en una página', async () => {
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 20))
    renderPage()
    await screen.findByText('Asado en el parque')

    expect(
      screen.queryByRole('navigation', { name: 'Paginación del listado' }),
    ).not.toBeInTheDocument()
  })

  it('Explorar_paginacionLimites: Anterior deshabilitado en la primera y Siguiente en la última', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque'], 45))
    renderPage()

    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText('Página 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
  })

  it('Explorar_respuestaViejaNoPisa: una respuesta vieja no pisa una búsqueda más nueva', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Asado en el parque')

    let resolveTechada!: (value: PageResponse<ActivitySummary>) => void
    let resolveMixta!: (value: PageResponse<ActivitySummary>) => void
    searchMock
      .mockImplementationOnce(() => new Promise((resolve) => (resolveTechada = resolve)))
      .mockImplementationOnce(() => new Promise((resolve) => (resolveMixta = resolve)))

    await user.click(pill('Techada'))
    await user.click(pill('Mixta'))
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(3))

    resolveMixta(pageOf(['Actividad mixta']))
    expect(await screen.findByText('Actividad mixta')).toBeInTheDocument()

    resolveTechada(pageOf(['Actividad techada']))
    await waitFor(() => expect(screen.queryByText('Actividad techada')).not.toBeInTheDocument())
    expect(screen.getByText('Actividad mixta')).toBeInTheDocument()
  })

  it('Explorar_vacioYError: sin resultados muestra el estado vacío', async () => {
    searchMock.mockResolvedValue(pageOf([]))
    renderPage()

    expect(await screen.findByText('No hay actividades para esos filtros.')).toBeInTheDocument()
  })

  it('Explorar_vacioYError: si la búsqueda falla muestra el mensaje de error', async () => {
    searchMock.mockRejectedValue(new Error('Servicio no disponible'))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible')
  })

  it('Explorar_cargando: muestra Cargando… y deshabilita Buscar mientras busca', async () => {
    let resolveSearch!: (value: PageResponse<ActivitySummary>) => void
    searchMock.mockImplementationOnce(() => new Promise((resolve) => (resolveSearch = resolve)))
    renderPage()

    expect(screen.getByText('Cargando…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled()

    resolveSearch(pageOf(['Asado en el parque']))

    expect(await screen.findByText('Asado en el parque')).toBeInTheDocument()
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeEnabled()
  })

  it('Explorar_errorSeLimpia: una búsqueda exitosa después de un error lo quita', async () => {
    const user = userEvent.setup()
    searchMock.mockRejectedValueOnce(new Error('Servicio no disponible'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible')

    await user.click(pill('Techada'))

    expect(await screen.findByText('Asado en el parque')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
