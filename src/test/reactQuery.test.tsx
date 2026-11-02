import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from '@/auth/AuthProvider'
import { AdminStatsTab } from '@/components/admin/AdminStatsTab'
import { NotificationProvider, useNotification } from '@/context/NotificationContext'
import {
  castVote,
  getActivity,
  getActivityWeather,
  getAdminStatistics,
  getHttpClientStatusHistory,
  getMyActivities,
  getNotifications,
  getOpenVoting,
  getUnreadNotificationsCount,
  getVotingDetail,
  joinActivity,
  markNotificationAsRead,
  searchActivities,
} from '@/lib/api'
import { shouldRetry } from '@/lib/queryClient'
import type {
  ActivityDetail,
  ActivitySummary,
  MyActivityItem,
  NotificationItem,
  PageResponse,
  VotingDetail,
} from '@/lib/types'
import { ActivityDetailPage } from '@/pages/ActivityDetailPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { MyActivitiesPage } from '@/pages/MyActivitiesPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { VotingPage } from '@/pages/VotingPage'
import { createTestQueryClient, renderWithProviders } from '@/test/renderWithProviders'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    castVote: vi.fn(),
    getActivity: vi.fn(),
    getActivityWeather: vi.fn(),
    getAdminStatistics: vi.fn(),
    getHttpClientStatusHistory: vi.fn(),
    getMyActivities: vi.fn(),
    getNotifications: vi.fn(),
    getOpenVoting: vi.fn(),
    getUnreadNotificationsCount: vi.fn(),
    getVotingDetail: vi.fn(),
    joinActivity: vi.fn(),
    markNotificationAsRead: vi.fn(),
    searchActivities: vi.fn(),
  }
})

const searchMock = vi.mocked(searchActivities)
const getActivityMock = vi.mocked(getActivity)
const getActivityWeatherMock = vi.mocked(getActivityWeather)
const getOpenVotingMock = vi.mocked(getOpenVoting)
const joinActivityMock = vi.mocked(joinActivity)
const getVotingDetailMock = vi.mocked(getVotingDetail)
const castVoteMock = vi.mocked(castVote)
const getUnreadCountMock = vi.mocked(getUnreadNotificationsCount)
const getNotificationsMock = vi.mocked(getNotifications)
const markAsReadMock = vi.mocked(markNotificationAsRead)
const getAdminStatisticsMock = vi.mocked(getAdminStatistics)
const getHttpClientStatusHistoryMock = vi.mocked(getHttpClientStatusHistory)
const getMyActivitiesMock = vi.mocked(getMyActivities)

function apiError(status: number, body: { code: string; message: string }) {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: {} as InternalAxiosRequestConfig,
    data: body,
  })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

function signIn(id = 'u-1') {
  localStorage.setItem('plancast.jwt', `token-${id}`)
  localStorage.setItem(
    'plancast.user',
    JSON.stringify({ id, username: id, email: `${id}@example.com`, role: 'USER' }),
  )
}

function refreshingIndicator() {
  return screen.getByText('Actualizando…').closest('[role="status"]')
}

function pageOf(titles: string[], total = titles.length): PageResponse<ActivitySummary> {
  return {
    items: titles.map((title) => ({
      externalId: `id-${title}`,
      title,
      scheduledAt: '2026-12-10T18:00:00Z',
      locationName: 'Parque Centenario',
      status: 'CONFIRMADA',
      participantsCount: 3,
      maxParticipants: 10,
    })),
    page: 0,
    size: 20,
    total,
    totalElements: total,
    totalPages: Math.ceil(total / 20),
  }
}

const baseActivity: ActivityDetail = {
  externalId: 'act-1',
  title: 'Fútbol 5 en Caballito',
  description: 'Partido semanal',
  activityType: 'AIRE_LIBRE',
  locationName: 'Canchas Caballito',
  latitude: -34.61,
  longitude: -58.44,
  scheduledAt: '2026-12-15T19:00:00Z',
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
  currentUserParticipant: false,
  createdAt: '2026-10-01T12:00:00Z',
  updatedAt: '2026-10-01T12:00:00Z',
}

function notification(externalId: string, title: string): NotificationItem {
  return {
    externalId,
    activityExternalId: `act-${externalId}`,
    activityTitle: title,
    type: 'CANCELLED',
    title: `La actividad ${title} fue cancelada.`,
    votingExternalId: null,
    cta: 'VIEW_ACTIVITY',
    read: false,
    createdAt: '2026-10-10T14:30:00Z',
  }
}

function myActivity(title: string): MyActivityItem {
  return {
    externalId: `id-${title}`,
    title,
    scheduledAt: '2026-12-01T18:00:00Z',
    locationName: 'Obelisco',
    status: 'CONFIRMADA',
    role: 'PARTICIPANT',
    openVotingExternalId: null,
  }
}

function BadgeProbe() {
  const { unreadCount } = useNotification()
  return <span data-testid="badge">{unreadCount}</span>
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
})

/** F-027 — casos de docs/features/e3-react-query.md. */
describe('Explorar con caché', () => {
  function renderExploreWithNavigation(queryClient = createTestQueryClient()) {
    return renderWithProviders(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<ExplorePage />} />
          <Route path="/activities/new" element={<Link to="/">Volver a explorar</Link>} />
        </Routes>
      </MemoryRouter>,
      { queryClient },
    )
  }

  it('Explorar_cacheAlVolver: vuelve sin Cargando… y sin una segunda búsqueda', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValue(pageOf(['Asado en el parque', 'Pádel']))
    renderExploreWithNavigation(createTestQueryClient({ staleTime: 30_000 }))
    await screen.findByText('Asado en el parque')

    await user.click(screen.getByRole('link', { name: 'Crear actividad' }))
    await user.click(screen.getByRole('link', { name: 'Volver a explorar' }))

    expect(screen.getByText('Asado en el parque')).toBeInTheDocument()
    expect(screen.getByText('Pádel')).toBeInTheDocument()
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()
    expect(searchMock).toHaveBeenCalledTimes(1)
  })

  it('Explorar_refetchEnSegundoPlano: con datos vencidos muestra los viejos y Actualizando…', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValueOnce(pageOf(['Asado en el parque']))
    renderExploreWithNavigation()
    await screen.findByText('Asado en el parque')
    expect(refreshingIndicator()).toHaveAttribute('aria-hidden', 'true')

    const next = deferred<PageResponse<ActivitySummary>>()
    searchMock.mockImplementationOnce(() => next.promise)
    await user.click(screen.getByRole('link', { name: 'Crear actividad' }))
    await user.click(screen.getByRole('link', { name: 'Volver a explorar' }))

    expect(screen.getByText('Asado en el parque')).toBeInTheDocument()
    expect(refreshingIndicator()).toHaveAttribute('aria-hidden', 'false')

    next.resolve(pageOf(['Asado actualizado']))
    expect(await screen.findByText('Asado actualizado')).toBeInTheDocument()
    expect(refreshingIndicator()).toHaveAttribute('aria-hidden', 'true')
  })

  it('Explorar_paginaMantieneAnterior: mientras llega la página 2 se ve la 1', async () => {
    const user = userEvent.setup()
    searchMock.mockResolvedValueOnce(pageOf(['Asado en el parque'], 45))
    renderExploreWithNavigation()
    await screen.findByText('Asado en el parque')

    const next = deferred<PageResponse<ActivitySummary>>()
    searchMock.mockImplementationOnce(() => next.promise)
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(screen.getByText('Asado en el parque')).toBeInTheDocument()
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()

    next.resolve(pageOf(['Segunda página'], 45))
    expect(await screen.findByText('Segunda página')).toBeInTheDocument()
  })
})

describe('Detalle de actividad', () => {
  function renderDetail(queryClient = createTestQueryClient()) {
    signIn()
    return renderWithProviders(
      <MemoryRouter initialEntries={['/activities/act-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/activities/:externalId" element={<ActivityDetailPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
      { queryClient },
    )
  }

  beforeEach(() => {
    getActivityWeatherMock.mockRejectedValue(new Error('Pronóstico no disponible'))
    getOpenVotingMock.mockResolvedValue(null)
  })

  it('Detalle_sumarseInvalida: sumarse vuelve a pedir el detalle e invalida Explorar y Mis actividades', async () => {
    const user = userEvent.setup()
    const queryClient = createTestQueryClient()
    const searchKey = [
      'activities',
      'search',
      { type: '', location: '', date: '', page: 0, size: 20 },
    ]
    const myActivitiesKey = ['me', 'activities', 'all']
    queryClient.setQueryData(searchKey, pageOf([]))
    queryClient.setQueryData(myActivitiesKey, { items: [] })
    getActivityMock
      .mockResolvedValueOnce(baseActivity)
      .mockResolvedValue({ ...baseActivity, currentUserParticipant: true, participantsCount: 7 })
    joinActivityMock.mockResolvedValue({})
    renderDetail(queryClient)

    await user.click(await screen.findByRole('button', { name: /Sumarme a la actividad/ }))

    expect(
      await screen.findByRole('button', { name: /Bajarme de la actividad/ }),
    ).toBeInTheDocument()
    expect(getActivityMock).toHaveBeenCalledTimes(2)
    expect(queryClient.getQueryState(searchKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(myActivitiesKey)?.isInvalidated).toBe(true)
  })

  it('Detalle_errorDeCarga: muestra el mensaje y no reintenta un 4xx', async () => {
    getActivityMock.mockRejectedValue(
      apiError(404, { code: 'ACTIVITY_NOT_FOUND', message: 'La actividad no existe' }),
    )
    renderDetail(createTestQueryClient({ retry: shouldRetry, retryDelay: 0 }))

    expect(await screen.findByRole('alert')).toHaveTextContent('La actividad no existe')
    expect(getActivityMock).toHaveBeenCalledTimes(1)
  })
})

describe('Votación', () => {
  it('Votacion_votarActualizaResultados: votar vuelve a pedir el detalle de la votación', async () => {
    const user = userEvent.setup()
    const voting: VotingDetail = {
      externalId: 'vote-1',
      activityExternalId: 'act-1',
      status: 'OPEN',
      openedAt: '2026-10-10T10:00:00Z',
      closesAt: '2026-12-15T17:00:00Z',
      requiredQuorum: 5,
      currentUserOptionExternalId: null,
      options: [
        {
          externalId: 'opt-keep',
          proposedAt: '2026-12-15T19:00:00Z',
          source: 'KEEP',
          votesCount: 1,
        },
      ],
    }
    getVotingDetailMock.mockResolvedValue(voting)
    getActivityMock.mockResolvedValue(baseActivity)
    castVoteMock.mockResolvedValue({
      externalId: 'v-1',
      votingExternalId: 'vote-1',
      optionExternalId: 'opt-keep',
      createdAt: '2026-10-11T12:00:00Z',
    })
    // VotingPage usa useAuth (alternativa manual del organizador, F-012)
    signIn()
    renderWithProviders(
      <MemoryRouter initialEntries={['/votings/vote-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/votings/:externalId" element={<VotingPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: /confirmar voto/i }))

    expect(await screen.findByText('¡Tu voto fue registrado exitosamente!')).toBeInTheDocument()
    await waitFor(() => expect(getVotingDetailMock).toHaveBeenCalledTimes(2))
  })
})

describe('Notificaciones', () => {
  function renderNotifications(withInbox: boolean) {
    signIn()
    return renderWithProviders(
      <MemoryRouter>
        <AuthProvider>
          <NotificationProvider>
            <BadgeProbe />
            {withInbox ? <NotificationsPage /> : null}
          </NotificationProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
  }

  it('Notificaciones_marcarLeidaActualizaBadge: la bandeja y el badge bajan a 1', async () => {
    const user = userEvent.setup()
    getUnreadCountMock
      .mockResolvedValueOnce({ unreadCount: 2 })
      .mockResolvedValue({ unreadCount: 1 })
    getNotificationsMock
      .mockResolvedValueOnce({
        items: [notification('n-1', 'Fútbol 5'), notification('n-2', 'Asado')],
      })
      .mockResolvedValue({ items: [notification('n-2', 'Asado')] })
    markAsReadMock.mockResolvedValue(undefined as never)
    renderNotifications(true)

    await screen.findByText('Fútbol 5')
    expect(screen.getByTestId('badge')).toHaveTextContent('2')

    await user.click(screen.getAllByRole('button', { name: /marcar leída/i })[0])

    await waitFor(() => expect(screen.queryByText('Fútbol 5')).not.toBeInTheDocument())
    expect(screen.getByText('Asado')).toBeInTheDocument()
    expect(screen.getByTestId('badge')).toHaveTextContent('1')
  })

  it('Notificaciones_pollingBadge: el badge se actualiza solo a los 30 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    getUnreadCountMock
      .mockResolvedValueOnce({ unreadCount: 0 })
      .mockResolvedValue({ unreadCount: 3 })
    renderNotifications(false)
    await waitFor(() => expect(getUnreadCountMock).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('badge')).toHaveTextContent('0')

    await act(() => vi.advanceTimersByTimeAsync(30_000))

    await waitFor(() => expect(screen.getByTestId('badge')).toHaveTextContent('3'))
  })

  it('Notificaciones_listaSoloConBandeja: sin la bandeja montada solo se pide el conteo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    getUnreadCountMock.mockResolvedValue({ unreadCount: 0 })
    renderNotifications(false)
    await waitFor(() => expect(getUnreadCountMock).toHaveBeenCalledTimes(1))

    await act(() => vi.advanceTimersByTimeAsync(30_000))

    await waitFor(() => expect(getUnreadCountMock).toHaveBeenCalledTimes(2))
    expect(getNotificationsMock).not.toHaveBeenCalled()
  })
})

describe('Admin', () => {
  it('Admin_forbiddenSinReintento: un 403 ADMIN_REQUIRED muestra AdminForbidden sin reintentar', async () => {
    getAdminStatisticsMock.mockRejectedValue(
      apiError(403, { code: 'ADMIN_REQUIRED', message: 'Solo administradores' }),
    )
    renderWithProviders(
      <MemoryRouter>
        <AdminStatsTab />
      </MemoryRouter>,
      { queryClient: createTestQueryClient({ retry: shouldRetry, retryDelay: 0 }) },
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No tenés permisos para ver esta sección',
    )
    expect(getAdminStatisticsMock).toHaveBeenCalledTimes(1)
    expect(getHttpClientStatusHistoryMock).not.toHaveBeenCalled()
  })

  it('Admin_muestraBreakerYSerie: un admin ve el circuit breaker y el cambio de estado', async () => {
    getAdminStatisticsMock.mockResolvedValue({
      activitiesTotal: 1,
      activitiesActiveToday: 0,
      usersTotal: 1,
      rescheduledLast7d: 0,
      byStatus: {
        PROPUESTA: 1,
        CONFIRMADA: 0,
        REPROGRAMADA: 0,
        CANCELADA: 0,
        FINALIZADA: 0,
      },
      weatherObservationsTotal: 4,
      weatherObservationsCached: 1,
      weatherByProvider: {
        OPEN_METEO: 2,
        OPENWEATHERMAP: 1,
        VISUALCROSSING: 0,
        LEGACY: 0,
      },
      notificationsTotal: 0,
      httpClients: [{ name: 'legacy-weather', circuitBreaker: 'OPEN', status: 'DOWN', errors: 4 }],
      weatherCaches: {
        current: { cacheHitRatio: 0.42 },
        legacy: { cacheHitRatio: 0.25 },
      },
    })
    getHttpClientStatusHistoryMock.mockResolvedValue({
      points: [
        {
          at: '2026-10-20T18:00:00Z',
          client: 'legacy-weather',
          circuitBreaker: 'OPEN',
          status: 'DOWN',
        },
      ],
    })
    renderWithProviders(
      <MemoryRouter>
        <AdminStatsTab />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Abierto')).toBeInTheDocument()
    expect(screen.getByText('25 %')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('Caído').length).toBeGreaterThanOrEqual(2))
    expect(getHttpClientStatusHistoryMock).toHaveBeenCalledTimes(1)
  })
})

describe('Sesión y errores', () => {
  function SessionHarness() {
    const { isAuthenticated, login, logout } = useAuth()
    return (
      <>
        <button type="button" onClick={logout}>
          Salir
        </button>
        <button
          type="button"
          onClick={() =>
            login('token-b', { id: 'u-b', username: 'b', email: 'b@example.com', role: 'USER' })
          }
        >
          Entrar como B
        </button>
        {isAuthenticated ? <MyActivitiesPage /> : null}
      </>
    )
  }

  it('Sesion_logoutLimpiaCache: el usuario B no ve las actividades cacheadas de A', async () => {
    const user = userEvent.setup()
    signIn('u-a')
    getMyActivitiesMock
      .mockResolvedValueOnce({ items: [myActivity('Actividad de A')] })
      .mockImplementationOnce(() => new Promise(() => {}))
    renderWithProviders(
      <MemoryRouter>
        <AuthProvider>
          <SessionHarness />
        </AuthProvider>
      </MemoryRouter>,
      { queryClient: createTestQueryClient({ staleTime: 30_000 }) },
    )
    await screen.findByText('Actividad de A')

    await user.click(screen.getByRole('button', { name: 'Salir' }))
    await user.click(screen.getByRole('button', { name: 'Entrar como B' }))

    expect(screen.getByText('Cargando actividades…')).toBeInTheDocument()
    expect(screen.queryByText('Actividad de A')).not.toBeInTheDocument()
    expect(getMyActivitiesMock).toHaveBeenCalledTimes(2)
  })

  it('ErrorDeRed_reintentaUnaVez: un error de red se reintenta una vez y después muestra el error', async () => {
    getMyActivitiesMock.mockRejectedValue(new AxiosError())
    renderWithProviders(
      <MemoryRouter>
        <MyActivitiesPage />
      </MemoryRouter>,
      { queryClient: createTestQueryClient({ retry: shouldRetry, retryDelay: 0 }) },
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar tus actividades',
    )
    expect(getMyActivitiesMock).toHaveBeenCalledTimes(2)
  })
})
