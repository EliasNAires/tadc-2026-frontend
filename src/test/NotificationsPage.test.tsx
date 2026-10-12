import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useNotification } from '@/context/NotificationContext'
import type { NotificationItem } from '@/lib/types'
import { NotificationsPage } from '@/pages/NotificationsPage'

vi.mock('@/context/NotificationContext', () => ({
  useNotification: vi.fn(),
}))

const useNotificationMock = vi.mocked(useNotification)

const mockUnreadItem: NotificationItem = {
  externalId: 'notif-1',
  activityExternalId: 'act-1',
  activityTitle: 'Fútbol 5',
  type: 'VOTING_OPENED',
  title: 'Se abrió una votación para reprogramar Fútbol 5 por malas condiciones climáticas.',
  votingExternalId: 'vote-1',
  cta: 'VOTE',
  read: false,
  createdAt: '2026-10-10T14:30:00Z',
}

const mockUnreadItem2: NotificationItem = {
  externalId: 'notif-2',
  activityExternalId: 'act-2',
  activityTitle: 'Asado al aire libre',
  type: 'CANCELLED',
  title: 'La actividad Asado al aire libre fue cancelada.',
  votingExternalId: null,
  cta: 'VIEW_ACTIVITY',
  read: false,
  createdAt: '2026-10-10T16:00:00Z',
}

const defaultContextValue = {
  unreadCount: 2,
  items: [mockUnreadItem, mockUnreadItem2],
  activeTab: 'unread' as const,
  loading: false,
  refreshing: false,
  loadError: null,
  actionLoading: false,
  actionError: null,
  setActiveTab: vi.fn(),
  fetchItems: vi.fn(),
  markAsRead: vi.fn().mockResolvedValue(undefined),
  markBulkAsRead: vi.fn().mockResolvedValue(undefined),
  clearActionError: vi.fn(),
  registerPage: vi.fn(),
  unregisterPage: vi.fn(),
}

function renderNotificationsPage() {
  return render(
    <MemoryRouter>
      <NotificationsPage />
    </MemoryRouter>,
  )
}

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useNotificationMock.mockReturnValue({ ...defaultContextValue })
  })

  it('registra y desregistra la página activa en el contexto', () => {
    const registerPageMock = vi.fn()
    const unregisterPageMock = vi.fn()
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      registerPage: registerPageMock,
      unregisterPage: unregisterPageMock,
    })

    const { unmount } = renderNotificationsPage()
    expect(registerPageMock).toHaveBeenCalledTimes(1)

    unmount()
    expect(unregisterPageMock).toHaveBeenCalledTimes(1)
  })

  it('muestra estado de carga mientras se obtienen las notificaciones', () => {
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      loading: true,
      items: [],
    })

    renderNotificationsPage()
    expect(screen.getByText('Cargando notificaciones…')).toBeInTheDocument()
  })

  it('muestra mensaje de error y permite reintentar si falla la carga', async () => {
    const user = userEvent.setup()
    const fetchItemsMock = vi.fn()
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      loadError: 'Error del servidor al obtener notificaciones',
      fetchItems: fetchItemsMock,
      items: [],
    })

    renderNotificationsPage()

    expect(screen.getByText('Error del servidor al obtener notificaciones')).toBeInTheDocument()

    const retryBtn = screen.getByRole('button', { name: /reintentar/i })
    await user.click(retryBtn)

    expect(fetchItemsMock).toHaveBeenCalledTimes(1)
  })

  it('muestra estado vacío cuando no hay notificaciones nuevas en la pestaña no vistas', () => {
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      items: [],
      activeTab: 'unread',
    })

    renderNotificationsPage()
    expect(screen.getByText('No tenés notificaciones nuevas')).toBeInTheDocument()
  })

  it('muestra estado vacío cuando no hay notificaciones en la pestaña vistas', () => {
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      items: [],
      activeTab: 'read',
    })

    renderNotificationsPage()
    expect(screen.getByText('No tenés notificaciones leídas')).toBeInTheDocument()
  })

  it('permite cambiar entre pestañas de No vistas y Vistas', async () => {
    const user = userEvent.setup()
    const setActiveTabMock = vi.fn()
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      setActiveTab: setActiveTabMock,
    })

    renderNotificationsPage()

    const vistasTab = screen.getByRole('button', { name: 'Vistas' })
    await user.click(vistasTab)

    expect(setActiveTabMock).toHaveBeenCalledWith('read')
  })

  it('renderiza la lista de notificaciones con sus datos correspondientes', () => {
    renderNotificationsPage()

    expect(screen.getByText('Fútbol 5')).toBeInTheDocument()
    expect(screen.getByText('Asado al aire libre')).toBeInTheDocument()
    expect(screen.getByText('Votación')).toBeInTheDocument()
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
  })

  it('permite marcar una sola notificación como leída', async () => {
    const user = userEvent.setup()
    const markAsReadMock = vi.fn().mockResolvedValue(undefined)
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      markAsRead: markAsReadMock,
    })

    renderNotificationsPage()

    const markSingleButtons = screen.getAllByRole('button', {
      name: /marcar leída/i,
    })
    await user.click(markSingleButtons[0])

    expect(markAsReadMock).toHaveBeenCalledWith('notif-1')
  })

  it('permite seleccionar todas y marcar como leídas masivamente', async () => {
    const user = userEvent.setup()
    const markBulkMock = vi.fn().mockResolvedValue(undefined)
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      markBulkAsRead: markBulkMock,
    })

    renderNotificationsPage()

    const selectAllCheckbox = screen.getByRole('checkbox', {
      name: /seleccionar todas/i,
    })
    await user.click(selectAllCheckbox)

    const markSelectedBtn = screen.getByRole('button', {
      name: /marcar como leídas \(2\)/i,
    })
    await user.click(markSelectedBtn)

    expect(markBulkMock).toHaveBeenCalledWith(['notif-1', 'notif-2'])
  })

  it('muestra mensaje de error de acción y permite cerrarlo', async () => {
    const user = userEvent.setup()
    const clearErrorMock = vi.fn()
    useNotificationMock.mockReturnValue({
      ...defaultContextValue,
      actionError: 'No se pudo marcar la notificación',
      clearActionError: clearErrorMock,
    })

    renderNotificationsPage()

    expect(screen.getByText('No se pudo marcar la notificación')).toBeInTheDocument()

    const closeBtn = screen.getByRole('button', { name: /cerrar/i })
    await user.click(closeBtn)

    expect(clearErrorMock).toHaveBeenCalledTimes(1)
  })
})
