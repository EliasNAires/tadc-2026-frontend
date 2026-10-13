import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ActivityVotingCard } from '@/components/activity-detail/ActivityVotingCard'
import { addDays, formatDate, formatDateTime, formatTimeOnly } from '@/lib/datetime'
import type { ActivityDetail, OpenVoting } from '@/lib/types'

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
  status: 'CONFIRMADA',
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
  allowedFrom: '08:00:00',
  allowedTo: '22:00:00',
  organizerId: 'org-1',
  organizerUsername: 'ignacio',
  participantsCount: 6,
  currentUserParticipant: true,
  createdAt: '2026-10-01T12:00:00Z',
  updatedAt: '2026-10-01T12:00:00Z',
}

const mockOpenVoting: OpenVoting = {
  externalId: 'vote-123',
  activityExternalId: 'act-123',
  status: 'OPEN',
  openedAt: '2026-10-14T19:00:00Z',
  closesAt: '2026-10-15T17:00:00Z',
  requiredQuorum: 5,
  options: [
    { externalId: 'opt-keep', proposedAt: '2026-10-15T19:00:00Z', source: 'KEEP' },
    { externalId: 'opt-auto', proposedAt: '2026-10-16T19:00:00Z', source: 'AUTOMATIC' },
  ],
}

const ALTERNATIVE_DATE = '2026-10-17T10:00'

let onAddManualOption: ReturnType<typeof vi.fn<(date: string) => Promise<void>>>

function renderCard(isOrganizer = true) {
  return render(
    <MemoryRouter>
      <ActivityVotingCard
        openVoting={mockOpenVoting}
        activity={mockActivity}
        isOrganizer={isOrganizer}
        onAddManualOption={onAddManualOption}
      />
    </MemoryRouter>,
  )
}

function dateInput() {
  return screen.getByLabelText('Fecha y horario de la alternativa')
}

function addButton() {
  return screen.getByRole('button', { name: 'Agregar alternativa' })
}

/**
 * F-012 — Casos de UI de `ActivityVotingCard` (sección homónima de
 * docs/features/e2-monitor-clima-votacion.md): banner de votación abierta, link a votar
 * y formulario de alternativa manual del organizador, con `onAddManualOption` mockeado.
 */
describe('ActivityVotingCard', () => {
  beforeEach(() => {
    onAddManualOption = vi.fn<(date: string) => Promise<void>>().mockResolvedValue(undefined)
  })

  it('VotacionCard_bannerYLink: muestra el banner, el cierre y el link a la votación', () => {
    renderCard()

    expect(screen.getByText('Votación Abierta')).toBeInTheDocument()
    expect(
      screen.getByText('El clima actual no es favorable — votá alternativas'),
    ).toBeInTheDocument()
    expect(screen.getByText(formatDateTime(mockOpenVoting.closesAt))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver alternativas y votar' })).toHaveAttribute(
      'href',
      '/votings/vote-123',
    )
  })

  it('VotacionCard_noOrganizador: sin formulario ni botón de alternativa', () => {
    renderCard(false)

    expect(screen.getByRole('link', { name: 'Ver alternativas y votar' })).toBeInTheDocument()
    expect(screen.queryByText('Agregar alternativa (Organizador)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Fecha y horario de la alternativa')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar alternativa' })).not.toBeInTheDocument()
  })

  it('VotacionCard_rangoPermitido: muestra el rango de fechas y horario permitidos', () => {
    renderCard()

    const expected = `Fechas permitidas: ${formatDate(mockActivity.scheduledAt)} al ${formatDate(
      addDays(mockActivity.scheduledAt, mockActivity.maxDaysAfter),
    )} (${formatTimeOnly(mockActivity.allowedFrom)} - ${formatTimeOnly(mockActivity.allowedTo)} hs).`

    expect(screen.getByText('Agregar alternativa (Organizador)')).toBeInTheDocument()
    expect(screen.getByText(expected)).toBeInTheDocument()
  })

  it('VotacionCard_agregarAlternativa: llama una vez con la fecha, deshabilita mientras envía y limpia el input', async () => {
    const user = userEvent.setup()
    let resolveAdd!: () => void
    onAddManualOption.mockImplementationOnce(
      () => new Promise<void>((resolve) => (resolveAdd = resolve)),
    )
    renderCard()

    fireEvent.change(dateInput(), { target: { value: ALTERNATIVE_DATE } })
    await user.click(addButton())

    expect(onAddManualOption).toHaveBeenCalledTimes(1)
    expect(onAddManualOption).toHaveBeenCalledWith(ALTERNATIVE_DATE)
    expect(addButton()).toBeDisabled()

    await act(async () => resolveAdd())

    await waitFor(() => expect(addButton()).toBeEnabled())
    expect(dateInput()).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('VotacionCard_agregarAlternativaError: muestra el error, conserva la fecha y rehabilita el botón', async () => {
    const user = userEvent.setup()
    onAddManualOption.mockRejectedValueOnce(new Error('La fecha está fuera de la política'))
    renderCard()

    fireEvent.change(dateInput(), { target: { value: ALTERNATIVE_DATE } })
    await user.click(addButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('La fecha está fuera de la política')
    expect(dateInput()).toHaveValue(ALTERNATIVE_DATE)
    expect(addButton()).toBeEnabled()
  })

  it('VotacionCard_errorSeLimpia: un reintento exitoso quita el error', async () => {
    const user = userEvent.setup()
    onAddManualOption.mockRejectedValueOnce(new Error('La fecha está fuera de la política'))
    renderCard()

    fireEvent.change(dateInput(), { target: { value: ALTERNATIVE_DATE } })
    await user.click(addButton())
    expect(await screen.findByRole('alert')).toBeInTheDocument()

    await user.click(addButton())

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(onAddManualOption).toHaveBeenCalledTimes(2)
  })

  it('VotacionCard_sinFecha: enviar sin fecha no llama a onAddManualOption', () => {
    renderCard()

    // submit directo: saltea la validación `required` del navegador para ejercitar el guard del handler
    fireEvent.submit(addButton().closest('form')!)

    expect(onAddManualOption).not.toHaveBeenCalled()
    expect(addButton()).toBeEnabled()
  })
})
