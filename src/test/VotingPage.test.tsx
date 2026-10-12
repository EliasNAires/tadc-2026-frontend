import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { castVote, getActivity, getVotingDetail, getVotingResults } from '@/lib/api'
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
  }
})

const getVotingDetailMock = vi.mocked(getVotingDetail)
const getActivityMock = vi.mocked(getActivity)
const castVoteMock = vi.mocked(castVote)
const getVotingResultsMock = vi.mocked(getVotingResults)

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
})
