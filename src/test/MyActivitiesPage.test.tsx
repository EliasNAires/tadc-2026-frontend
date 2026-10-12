import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMyActivities } from '@/lib/api'
import type { MyActivityItem } from '@/lib/types'
import { MyActivitiesPage } from '@/pages/MyActivitiesPage'
import { renderWithProviders as render } from '@/test/renderWithProviders'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    getMyActivities: vi.fn(),
  }
})

const getMyActivitiesMock = vi.mocked(getMyActivities)

function item(
  overrides: Partial<MyActivityItem> & Pick<MyActivityItem, 'externalId' | 'title'>,
): MyActivityItem {
  return {
    scheduledAt: '2026-12-01T18:00:00Z',
    locationName: 'Obelisco',
    status: 'CONFIRMADA',
    role: 'PARTICIPANT',
    openVotingExternalId: null,
    ...overrides,
  }
}

const items: MyActivityItem[] = [
  item({ externalId: 'a-3', title: 'Tercera', scheduledAt: '2026-12-30T18:00:00Z' }),
  item({
    externalId: 'a-1',
    title: 'Primera',
    scheduledAt: '2026-12-01T18:00:00Z',
    status: 'PROPUESTA',
  }),
  item({
    externalId: 'a-2',
    title: 'Segunda',
    scheduledAt: '2026-12-15T18:00:00Z',
    role: 'ORGANIZER',
  }),
  item({ externalId: 'a-c', title: 'Cancelada una', status: 'CANCELADA' }),
  item({ externalId: 'a-f', title: 'Finalizada una', status: 'FINALIZADA' }),
]

function titles() {
  return screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
}

async function renderPage() {
  render(
    <MemoryRouter>
      <MyActivitiesPage />
    </MemoryRouter>,
  )
  await screen.findByRole('region', { name: 'Lista de actividades' })
}

describe('MyActivitiesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMyActivitiesMock.mockResolvedValue({ items })
  })

  it('carga una sola vez con rol "all" y muestra Cargando… mientras tanto', async () => {
    render(
      <MemoryRouter>
        <MyActivitiesPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Cargando actividades…')).toBeInTheDocument()
    await screen.findByText('Primera')
    expect(getMyActivitiesMock).toHaveBeenCalledTimes(1)
    expect(getMyActivitiesMock).toHaveBeenCalledWith('all')
  })

  it('por defecto muestra solo las activas, ordenadas de la más próxima a la más lejana', async () => {
    await renderPage()

    expect(titles()).toEqual(['Primera', 'Segunda', 'Tercera'])
    expect(screen.queryByText('Cancelada una')).not.toBeInTheDocument()
    expect(screen.queryByText('Finalizada una')).not.toBeInTheDocument()
  })

  it('el filtro de estado "Todas" incluye canceladas y finalizadas', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.selectOptions(screen.getByLabelText('Estado:'), 'all')

    expect(titles()).toHaveLength(5)
    expect(screen.getByText('Cancelada una')).toBeInTheDocument()
    expect(screen.getByText('Finalizada una')).toBeInTheDocument()
  })

  it('el filtro de estado puntual muestra solo ese estado, sin volver a llamar a la API', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.selectOptions(screen.getByLabelText('Estado:'), 'CANCELADA')

    expect(titles()).toEqual(['Cancelada una'])
    expect(getMyActivitiesMock).toHaveBeenCalledTimes(1)
  })

  it('el filtro de rol vuelve a consultar la API con ese rol', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.click(screen.getByRole('button', { name: 'Organizo' }))

    expect(getMyActivitiesMock).toHaveBeenLastCalledWith('organizer')
    expect(getMyActivitiesMock).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('button', { name: 'Participo' }))
    expect(getMyActivitiesMock).toHaveBeenLastCalledWith('participant')
  })

  it('Limpiar restablece rol y estado a "todas"', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.click(screen.getByRole('button', { name: 'Organizo' }))
    await user.click(screen.getByRole('button', { name: 'Limpiar' }))

    expect(getMyActivitiesMock).toHaveBeenLastCalledWith('all')
    expect(screen.getByLabelText('Estado:')).toHaveValue('all')
    expect(titles()).toHaveLength(5)
    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument()
  })

  it('sin resultados para los filtros muestra el estado vacío y permite limpiar filtros', async () => {
    const user = userEvent.setup()
    getMyActivitiesMock.mockResolvedValue({ items: [items[3]] })
    render(
      <MemoryRouter>
        <MyActivitiesPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText('No se encontraron actividades con los filtros seleccionados.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))

    expect(await screen.findByText('Cancelada una')).toBeInTheDocument()
  })

  it('muestra el mensaje de error si falla la carga', async () => {
    getMyActivitiesMock.mockRejectedValue(new Error('Servicio no disponible'))
    render(
      <MemoryRouter>
        <MyActivitiesPage />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible')
  })
})
