import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/auth/AuthProvider'
import {
  addReschedulingOption,
  castVote,
  getActivity,
  getVotingDetail,
  getVotingResults,
} from '@/lib/api'
import { localDateTimeToIso } from '@/lib/datetime'
import type { ActivityDetail, VotingDetail, VotingResults } from '@/lib/types'
import { VotingPage } from '@/pages/VotingPage'
import { renderWithProviders } from '@/test/renderWithProviders'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    getVotingDetail: vi.fn(),
    getActivity: vi.fn(),
    castVote: vi.fn(),
    getVotingResults: vi.fn(),
    addReschedulingOption: vi.fn(),
  }
})

vi.mock('@/auth/AuthProvider', () => ({
  useAuth: vi.fn(),
}))

const getVotingDetailMock = vi.mocked(getVotingDetail)
const getActivityMock = vi.mocked(getActivity)
const castVoteMock = vi.mocked(castVote)
const getVotingResultsMock = vi.mocked(getVotingResults)
const addReschedulingOptionMock = vi.mocked(addReschedulingOption)
const useAuthMock = vi.mocked(useAuth)

function mockLoggedUser(id: string) {
  useAuthMock.mockReturnValue({
    user: { id, email: `${id}@plancast.com`, username: id, role: 'USER' },
    token: 'jwt-token',
    isAuthenticated: true,
    isAdmin: false,
    login: vi.fn(),
    logout: vi.fn(),
  })
}

const ALTERNATIVE_DATE = '2026-10-17T10:00'

const mockActivity: ActivityDetail = {
  externalId: 'act-123',
  title: 'Fútbol 5 en Caballito',
  description: 'Partido semanal con amigos',
  activityType: 'AIRE_LIBRE',
  locationName: 'Canchas Caballito',
  latitude: -34.61,
  longitude: -58.44,
  scheduledAt: '2026-10-15T19:00:00Z',
  minParticipants: 5,
  maxParticipants: 10,
  status: 'PROPUESTA',
  warningAnticipation: 'PT24H',
  joinClosesHoursBefore: 4,
  leaveClosesHoursBefore: 2,
  votingClosesHoursBefore: 2,
  requiredQuorum: 5,
  maxRainProbability: 40,
  minTemperature: 10,
  maxTemperature: 30,
  maxWindSpeed: 30,
  maxDaysAfter: 7,
  allowedFrom: '08:00',
  allowedTo: '22:00',
  organizerId: 'org-1',
  organizerUsername: 'ignacio',
  participantsCount: 6,
  currentUserParticipant: true,
  createdAt: '2026-10-01T12:00:00Z',
  updatedAt: '2026-10-01T12:00:00Z',
}

const mockVotingOpen: VotingDetail = {
  externalId: 'vote-123',
  activityExternalId: 'act-123',
  status: 'OPEN',
  openedAt: '2026-10-10T10:00:00Z',
  closesAt: '2026-10-15T17:00:00Z',
  requiredQuorum: 5,
  currentUserOptionExternalId: null,
  options: [
    {
      externalId: 'opt-keep',
      proposedAt: '2026-10-15T19:00:00Z',
      source: 'KEEP',
      votesCount: 2,
    },
    {
      externalId: 'opt-auto',
      proposedAt: '2026-10-16T19:00:00Z',
      source: 'AUTOMATIC',
      votesCount: 1,
    },
  ],
}

function renderVotingPage(votingId = 'vote-123') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[`/votings/${votingId}`]}>
      <Routes>
        <Route path="/votings/:externalId" element={<VotingPage />} />
        <Route path="/me/activities" element={<div>Mis actividades</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('VotingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getVotingDetailMock.mockResolvedValue(mockVotingOpen)
    getActivityMock.mockResolvedValue(mockActivity)
    mockLoggedUser('participant-1')
  })

  it('muestra estado de carga mientras se obtienen los datos', () => {
    getVotingDetailMock.mockReturnValue(new Promise(() => {}))
    renderVotingPage()
    expect(screen.getByText('Cargando votación...')).toBeInTheDocument()
  })

  it('muestra mensaje de error si falla la carga de la votación', async () => {
    getVotingDetailMock.mockRejectedValue(new Error('Votación no encontrada'))
    renderVotingPage()

    expect(await screen.findByText('No se pudo abrir la votación')).toBeInTheDocument()
    expect(screen.getByText('Votación no encontrada')).toBeInTheDocument()
  })

  it('renderiza el detalle de la votación y opciones disponibles', async () => {
    renderVotingPage()

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Fútbol 5 en Caballito',
    )
    expect(screen.getByText('Fecha Original')).toBeInTheDocument()
    expect(screen.getByText('Sugerida Clima')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /confirmar voto/i })).toBeInTheDocument()
  })

  it('permite seleccionar una opción y emitir un voto exitosamente', async () => {
    const user = userEvent.setup()
    castVoteMock.mockResolvedValue({
      externalId: 'v-1',
      votingExternalId: 'vote-123',
      optionExternalId: 'opt-auto',
      createdAt: '2026-10-11T12:00:00Z',
    })

    const updatedVoting: VotingDetail = {
      ...mockVotingOpen,
      currentUserOptionExternalId: 'opt-auto',
      options: [
        { ...mockVotingOpen.options[0], votesCount: 2 },
        { ...mockVotingOpen.options[1], votesCount: 2 },
      ],
    }
    getVotingDetailMock.mockResolvedValueOnce(mockVotingOpen).mockResolvedValueOnce(updatedVoting)

    renderVotingPage()

    await screen.findByRole('heading', { level: 1 })

    const radioAuto = screen.getByDisplayValue('opt-auto')
    await user.click(radioAuto)

    const submitBtn = screen.getByRole('button', { name: /confirmar voto/i })
    await user.click(submitBtn)

    expect(castVoteMock).toHaveBeenCalledWith('vote-123', 'opt-auto')
    expect(await screen.findByText('¡Tu voto fue registrado exitosamente!')).toBeInTheDocument()
  })

  it('muestra mensaje de actualización cuando se cambia un voto previo', async () => {
    const user = userEvent.setup()
    const votingWithVote: VotingDetail = {
      ...mockVotingOpen,
      currentUserOptionExternalId: 'opt-keep',
    }
    getVotingDetailMock.mockResolvedValue(votingWithVote)
    castVoteMock.mockResolvedValue({
      externalId: 'v-1',
      votingExternalId: 'vote-123',
      optionExternalId: 'opt-auto',
      createdAt: '2026-10-11T12:00:00Z',
      updatedAt: '2026-10-11T13:00:00Z',
    })

    renderVotingPage()
    await screen.findByRole('heading', { level: 1 })

    const radioAuto = screen.getByDisplayValue('opt-auto')
    await user.click(radioAuto)

    const submitBtn = screen.getByRole('button', { name: /cambiar voto/i })
    await user.click(submitBtn)

    expect(await screen.findByText('¡Tu voto fue actualizado exitosamente!')).toBeInTheDocument()
  })

  it('muestra mensaje de error si falla la emisión del voto', async () => {
    const user = userEvent.setup()
    castVoteMock.mockRejectedValue(new Error('Plazo de votación vencido'))

    renderVotingPage()
    await screen.findByRole('heading', { level: 1 })

    const submitBtn = screen.getByRole('button', { name: /confirmar voto/i })
    await user.click(submitBtn)

    expect(await screen.findByText('Plazo de votación vencido')).toBeInTheDocument()
  })

  it('muestra resultados cuando la votación está resuelta', async () => {
    const resolvedVoting: VotingDetail = {
      ...mockVotingOpen,
      status: 'RESOLVED',
      winnerOptionExternalId: 'opt-auto',
    }
    const mockResults: VotingResults = {
      votingExternalId: 'vote-123',
      status: 'RESOLVED',
      winnerOptionExternalId: 'opt-auto',
      options: [
        {
          externalId: 'opt-auto',
          proposedAt: '2026-10-16T19:00:00Z',
          votesCount: 2,
        },
        {
          externalId: 'opt-keep',
          proposedAt: '2026-10-15T19:00:00Z',
          votesCount: 1,
        },
      ],
    }

    getVotingDetailMock.mockResolvedValue(resolvedVoting)
    getVotingResultsMock.mockResolvedValue(mockResults)

    renderVotingPage()

    expect(await screen.findByText('Votación Finalizada')).toBeInTheDocument()
    expect(screen.getByText('Opción Ganadora')).toBeInTheDocument()
  })
  describe('alternativa manual del organizador', () => {
    const addButton = () => screen.getByRole('button', { name: 'Agregar alternativa' })
    const dateInput = () => screen.getByLabelText('Fecha y horario de la alternativa')

    it('VotacionPagina_organizadorAgregaAlternativa', async () => {
      // organizerId comparado sin distinguir mayúsculas, como en el detalle
      mockLoggedUser('ORG-1')
      const withManual: VotingDetail = {
        ...mockVotingOpen,
        options: [
          ...mockVotingOpen.options,
          {
            externalId: 'opt-manual',
            proposedAt: localDateTimeToIso(ALTERNATIVE_DATE),
            source: 'MANUAL',
            votesCount: 0,
          },
        ],
      }
      getVotingDetailMock.mockResolvedValueOnce(mockVotingOpen).mockResolvedValue(withManual)
      addReschedulingOptionMock.mockResolvedValue({
        votingExternalId: 'vote-123',
        option: {
          externalId: 'opt-manual',
          proposedAt: localDateTimeToIso(ALTERNATIVE_DATE),
          source: 'MANUAL',
        },
      })

      renderVotingPage()
      expect(await screen.findByText('Agregar alternativa (Organizador)')).toBeInTheDocument()
      expect(screen.getByText(/^Fechas permitidas:/)).toBeInTheDocument()
      expect(screen.queryByText('Propuesta Organizador')).not.toBeInTheDocument()
      const detailCallsBefore = getVotingDetailMock.mock.calls.length

      fireEvent.change(dateInput(), { target: { value: ALTERNATIVE_DATE } })
      fireEvent.click(addButton())

      await waitFor(() =>
        expect(addReschedulingOptionMock).toHaveBeenCalledWith(
          'act-123',
          localDateTimeToIso(ALTERNATIVE_DATE),
        ),
      )
      expect(addReschedulingOptionMock).toHaveBeenCalledTimes(1)
      expect(await screen.findByText('Propuesta Organizador')).toBeInTheDocument()
      expect(getVotingDetailMock.mock.calls.length).toBeGreaterThan(detailCallsBefore)
      expect(dateInput()).toHaveValue('')
    })

    it('VotacionPagina_noOrganizadorSinFormulario', async () => {
      renderVotingPage()
      await screen.findByRole('heading', { level: 1 })

      expect(screen.queryByText('Agregar alternativa (Organizador)')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Agregar alternativa' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /confirmar voto/i })).toBeInTheDocument()
    })

    it('VotacionPagina_votacionCerradaSinFormulario', async () => {
      mockLoggedUser('org-1')
      getVotingDetailMock.mockResolvedValue({
        ...mockVotingOpen,
        status: 'RESOLVED',
        winnerOptionExternalId: 'opt-auto',
      })
      getVotingResultsMock.mockResolvedValue({
        votingExternalId: 'vote-123',
        status: 'RESOLVED',
        winnerOptionExternalId: 'opt-auto',
        options: [],
      })

      renderVotingPage()
      expect(await screen.findByText('Votación Finalizada')).toBeInTheDocument()

      expect(screen.queryByText('Agregar alternativa (Organizador)')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Fecha y horario de la alternativa')).not.toBeInTheDocument()
    })

    it('VotacionPagina_errorFueraDePolitica', async () => {
      mockLoggedUser('org-1')
      addReschedulingOptionMock.mockRejectedValue(
        new Error('La alternativa manual queda fuera de la política de reprogramación.'),
      )

      renderVotingPage()
      await screen.findByText('Agregar alternativa (Organizador)')

      fireEvent.change(dateInput(), { target: { value: ALTERNATIVE_DATE } })
      fireEvent.click(addButton())

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'La alternativa manual queda fuera de la política de reprogramación.',
      )
      expect(dateInput()).toHaveValue(ALTERNATIVE_DATE)
      expect(addButton()).toBeEnabled()
      expect(screen.queryByText('Propuesta Organizador')).not.toBeInTheDocument()
    })
  })
})
