import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createActivity, updateActivity } from '@/lib/api'
import type { ActivityDetail } from '@/lib/types'
import { CreateActivityPage } from '@/pages/CreateActivityPage'
import { renderWithProviders } from '@/test/renderWithProviders'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    createActivity: vi.fn(),
    updateActivity: vi.fn(),
  }
})

// Mock de LocationMapPicker para evitar dependencias de Leaflet en jsdom
vi.mock('@/components/LocationMapPicker', () => ({
  LocationMapPicker: ({
    onChange,
  }: {
    onChange: (loc: { latitude: number; longitude: number; locationName: string }) => void
  }) => (
    <div data-testid="mock-map-picker">
      <button
        type="button"
        onClick={() =>
          onChange({
            latitude: -34.6037,
            longitude: -58.3816,
            locationName: 'Obelisco, Buenos Aires',
          })
        }
      >
        Elegir Obelisco
      </button>
    </div>
  ),
}))

const createActivityMock = vi.mocked(createActivity)
const updateActivityMock = vi.mocked(updateActivity)

// Fecha futura relativa a hoy: el formulario rechaza fechas pasadas y una fija vence.
const inThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
inThirtyDays.setUTCHours(18, 0, 0, 0)

const mockCreatedActivity: ActivityDetail = {
  externalId: 'new-act-123',
  title: 'Torneo de Pádel',
  description: 'Torneo relámpago',
  activityType: 'AIRE_LIBRE',
  locationName: 'Obelisco, Buenos Aires',
  latitude: -34.6037,
  longitude: -58.3816,
  scheduledAt: inThirtyDays.toISOString(),
  minParticipants: 2,
  maxParticipants: 12,
  status: 'PROPUESTA',
  warningAnticipation: 'PT24H',
  joinClosesHoursBefore: 12,
  leaveClosesHoursBefore: 6,
  votingClosesHoursBefore: 6,
  requiredQuorum: 2,
  maxRainProbability: 40,
  minTemperature: 10,
  maxTemperature: 32,
  maxWindSpeed: 30,
  maxDaysAfter: 7,
  allowedFrom: '08:00',
  allowedTo: '20:00',
  organizerId: 'org-1',
  organizerUsername: 'usuario1',
  participantsCount: 1,
  currentUserParticipant: true,
  createdAt: '2026-10-01T12:00:00Z',
  updatedAt: '2026-10-01T12:00:00Z',
}

function renderCreateActivityPage() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/activities/new']}>
      <Routes>
        <Route path="/activities/new" element={<CreateActivityPage />} />
        <Route
          path="/activities/:externalId"
          element={<div data-testid="detail-page">Detalle de actividad creada</div>}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CreateActivityPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createActivityMock.mockResolvedValue(mockCreatedActivity)
  })

  it('renderiza el formulario con sus secciones principales', () => {
    renderCreateActivityPage()

    expect(screen.getByRole('heading', { name: 'Crear actividad' })).toBeInTheDocument()
    expect(screen.getByLabelText(/título/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/descripción/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publicar actividad' })).toBeInTheDocument()
  })

  it('valida que se deba seleccionar una ubicación en el mapa antes de publicar', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    const titleInput = screen.getByLabelText(/título/i)
    await user.type(titleInput, 'Torneo de Pádel')

    const submitBtn = screen.getByRole('button', { name: 'Publicar actividad' })
    await user.click(submitBtn)

    expect(
      await screen.findByText('Elegí un punto en el mapa antes de publicar.'),
    ).toBeInTheDocument()
    expect(createActivityMock).not.toHaveBeenCalled()
  })

  it('valida que el quórum requerido esté comprendido entre el mínimo y máximo de participantes', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    // Seleccionamos ubicación
    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))

    const titleInput = screen.getByLabelText(/título/i)
    await user.type(titleInput, 'Torneo de Pádel')

    // Modificamos el quórum a un valor menor que minParticipants (default min: 2, max: 12)
    const quorumInput = screen.getByLabelText(/quórum requerido/i)
    await user.clear(quorumInput)
    await user.type(quorumInput, '1')

    const submitBtn = screen.getByRole('button', { name: 'Publicar actividad' })
    const form = submitBtn.closest('form')!
    fireEvent.submit(form)

    expect(
      await screen.findByText('El quórum requerido debe estar entre 2 y 12.'),
    ).toBeInTheDocument()
    expect(quorumInput).toHaveAttribute('aria-invalid', 'true')
    expect(createActivityMock).not.toHaveBeenCalled()
  })

  it('valida que la fecha programada sea posterior a la actual', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))
    const titleInput = screen.getByLabelText(/título/i)
    await user.type(titleInput, 'Torneo de Pádel')

    // Fecha en el pasado
    const dateInput = screen.getByLabelText(/fecha y horario/i)
    await user.clear(dateInput)
    await user.type(dateInput, '2020-01-01T10:00')

    const submitBtn = screen.getByRole('button', { name: 'Publicar actividad' })
    const form = submitBtn.closest('form')!
    fireEvent.submit(form)

    expect(
      await screen.findByText('La fecha y horario tienen que ser posteriores a ahora.'),
    ).toBeInTheDocument()
    expect(createActivityMock).not.toHaveBeenCalled()
  })

  it('envía los datos correctos y navega al detalle de la actividad al publicar con éxito', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    // 1. Ubicación
    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))

    // 2. Datos
    const titleInput = screen.getByLabelText(/título/i)
    await user.type(titleInput, 'Torneo de Pádel')

    const descInput = screen.getByLabelText(/descripción/i)
    await user.type(descInput, 'Torneo relámpago con amigos')

    // 3. Submit
    const submitBtn = screen.getByRole('button', { name: 'Publicar actividad' })
    await user.click(submitBtn)

    expect(createActivityMock).toHaveBeenCalledTimes(1)
    expect(createActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Torneo de Pádel',
        description: 'Torneo relámpago con amigos',
        locationName: 'Obelisco, Buenos Aires',
        latitude: -34.6037,
        longitude: -58.3816,
        minParticipants: 2,
        maxParticipants: 12,
        requiredQuorum: 2,
      }),
    )

    expect(await screen.findByTestId('detail-page')).toBeInTheDocument()
  })

  it('muestra mensaje de error si la API de creación de actividad falla', async () => {
    const user = userEvent.setup()
    createActivityMock.mockRejectedValue(new Error('Conflicto de horario con otra actividad'))

    renderCreateActivityPage()

    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))
    const titleInput = screen.getByLabelText(/título/i)
    await user.type(titleInput, 'Torneo de Pádel')

    const submitBtn = screen.getByRole('button', { name: 'Publicar actividad' })
    await user.click(submitBtn)

    expect(await screen.findByText('Conflicto de horario con otra actividad')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publicar actividad' })).toBeEnabled()
  })

  it('valida que el máximo de participantes no sea menor que el mínimo', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))
    await user.type(screen.getByLabelText(/título/i), 'Torneo de Pádel')
    const minInput = screen.getByLabelText(/mín\. participantes/i)
    await user.clear(minInput)
    await user.type(minInput, '10')
    const maxInput = screen.getByLabelText(/máx\. participantes/i)
    await user.clear(maxInput)
    await user.type(maxInput, '5')

    await user.click(screen.getByRole('button', { name: 'Publicar actividad' }))

    expect(
      await screen.findByText('Tiene que ser mayor o igual al mínimo de participantes.'),
    ).toBeInTheDocument()
    expect(maxInput).toHaveAttribute('aria-invalid', 'true')
    expect(createActivityMock).not.toHaveBeenCalled()
  })

  it('exige título y lo marca en el campo', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))
    await user.click(screen.getByRole('button', { name: 'Publicar actividad' }))

    const message = await screen.findByText('Ingresá un título.')
    expect(message).toHaveAttribute('id', 'title-error')
    expect(screen.getByLabelText(/título/i)).toHaveAccessibleDescription('Ingresá un título.')
    expect(createActivityMock).not.toHaveBeenCalled()
  })

  it('envía números como number y la fecha en ISO', async () => {
    const user = userEvent.setup()
    renderCreateActivityPage()

    await user.click(screen.getByRole('button', { name: 'Elegir Obelisco' }))
    await user.type(screen.getByLabelText(/título/i), 'Torneo de Pádel')
    await user.click(screen.getByRole('button', { name: 'Publicar actividad' }))

    expect(createActivityMock).toHaveBeenCalledTimes(1)
    const body = createActivityMock.mock.calls[0][0]
    expect(body).toEqual(
      expect.objectContaining({
        activityType: 'AIRE_LIBRE',
        maxRainProbability: 40,
        maxWindSpeed: 30,
        minTemperature: 10,
        maxTemperature: 32,
        warningAnticipation: 'PT24H',
        joinClosesHoursBefore: 12,
        leaveClosesHoursBefore: 6,
        votingClosesHoursBefore: 6,
        maxDaysAfter: 7,
        allowedFrom: '08:00',
        allowedTo: '20:00',
      }),
    )
    expect(body.scheduledAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/)
    expect(body).not.toHaveProperty('location')
  })

  it('en modo edición precarga los valores y guarda con updateActivity', async () => {
    const user = userEvent.setup()
    updateActivityMock.mockResolvedValue({ ...mockCreatedActivity, title: 'Pádel nocturno' })
    renderWithProviders(
      <MemoryRouter initialEntries={['/activities/new-act-123/edit']}>
        <Routes>
          <Route
            path="/activities/:externalId/edit"
            element={<CreateActivityPage initial={mockCreatedActivity} />}
          />
          <Route path="/activities/:externalId" element={<div data-testid="detail-page" />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Editar actividad' })).toBeInTheDocument()
    const titleInput = screen.getByLabelText(/título/i)
    expect(titleInput).toHaveValue('Torneo de Pádel')
    expect(screen.getByLabelText(/máx\. participantes/i)).toHaveValue(12)

    await user.clear(titleInput)
    await user.type(titleInput, 'Pádel nocturno')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(updateActivityMock).toHaveBeenCalledWith(
      'new-act-123',
      expect.objectContaining({
        title: 'Pádel nocturno',
        locationName: 'Obelisco, Buenos Aires',
        maxParticipants: 12,
        requiredQuorum: 2,
      }),
    )
    expect(createActivityMock).not.toHaveBeenCalled()
    expect(await screen.findByTestId('detail-page')).toBeInTheDocument()
  })
})
