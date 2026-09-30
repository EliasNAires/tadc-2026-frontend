import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createActivity } from '@/lib/api'
import type { ActivityDetail } from '@/lib/types'
import { CreateActivityPage } from '@/pages/CreateActivityPage'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    createActivity: vi.fn(),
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

const mockCreatedActivity: ActivityDetail = {
  externalId: 'new-act-123',
  title: 'Torneo de Pádel',
  description: 'Torneo relámpago',
  activityType: 'AIRE_LIBRE',
  locationName: 'Obelisco, Buenos Aires',
  latitude: -34.6037,
  longitude: -58.3816,
  scheduledAt: '2026-12-01T18:00:00Z',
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
  return render(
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
      screen.getByText('Elegí un punto en el mapa antes de publicar.'),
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
      screen.getByText('El quórum requerido debe estar entre 2 y 12.'),
    ).toBeInTheDocument()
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
      screen.getByText('La fecha y horario tienen que ser posteriores a ahora.'),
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

    expect(
      await screen.findByTestId('detail-page'),
    ).toBeInTheDocument()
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

    expect(
      await screen.findByText('Conflicto de horario con otra actividad'),
    ).toBeInTheDocument()
  })
})
