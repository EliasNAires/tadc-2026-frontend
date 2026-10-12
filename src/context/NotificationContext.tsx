import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import {
  useMarkNotificationAsRead,
  useMarkNotificationsAsReadBulk,
  useNotifications,
  useUnreadCount,
} from '@/hooks/queries/notifications'
import { getApiErrorMessage } from '@/lib/api'
import type { NotificationItem } from '@/lib/types'

export type FilterTab = 'unread' | 'read'

type NotificationContextValue = {
  unreadCount: number
  items: NotificationItem[]
  activeTab: FilterTab
  loading: boolean
  refreshing: boolean
  loadError: string | null
  actionLoading: boolean
  actionError: string | null
  setActiveTab: (tab: FilterTab) => void
  fetchItems: () => void
  markAsRead: (externalId: string) => Promise<void>
  markBulkAsRead: (externalIds: string[]) => Promise<void>
  clearActionError: () => void
  registerPage: () => void
  unregisterPage: () => void
}

const NotificationContext = createContext<NotificationContextValue | null>(null)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const [activeTab, setActiveTabState] = useState<FilterTab>('unread')
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPageMounted, setIsPageMounted] = useState(false)

  // El badge se consulta siempre que haya sesión; la lista, solo con la bandeja montada.
  const unreadCountQuery = useUnreadCount(isAuthenticated)
  const listQuery = useNotifications(activeTab === 'read', isAuthenticated && isPageMounted)
  const markAsReadMutation = useMarkNotificationAsRead()
  const markBulkMutation = useMarkNotificationsAsReadBulk()

  const registerPage = useCallback(() => {
    setActionError(null)
    setIsPageMounted(true)
  }, [])

  const unregisterPage = useCallback(() => {
    setIsPageMounted(false)
  }, [])

  const setActiveTab = useCallback((tab: FilterTab) => {
    setActionError(null)
    setActiveTabState(tab)
  }, [])

  const clearActionError = useCallback(() => {
    setActionError(null)
  }, [])

  const { refetch } = listQuery
  const fetchItems = useCallback(() => {
    refetch()
  }, [refetch])

  const { mutateAsync: markAsReadAsync } = markAsReadMutation
  const markAsRead = useCallback(
    async (externalId: string) => {
      setActionError(null)
      try {
        await markAsReadAsync(externalId)
      } catch (err) {
        setActionError(getApiErrorMessage(err, 'No se pudo marcar la notificación como leída.'))
        throw err
      }
    },
    [markAsReadAsync],
  )

  const { mutateAsync: markBulkAsync } = markBulkMutation
  const markBulkAsRead = useCallback(
    async (externalIds: string[]) => {
      if (externalIds.length === 0) return
      setActionError(null)
      try {
        await markBulkAsync(externalIds)
      } catch (err) {
        setActionError(
          getApiErrorMessage(err, 'No se pudieron marcar las notificaciones seleccionadas.'),
        )
        throw err
      }
    },
    [markBulkAsync],
  )

  const unreadCount = isAuthenticated ? (unreadCountQuery.data?.unreadCount ?? 0) : 0
  const items = listQuery.data?.items
  const loading = isPageMounted && listQuery.isPending
  const refreshing = listQuery.isFetching && !listQuery.isPending
  const loadError =
    listQuery.error && !listQuery.data
      ? getApiErrorMessage(listQuery.error, 'No se pudieron cargar las notificaciones.')
      : null
  const actionLoading = markAsReadMutation.isPending || markBulkMutation.isPending

  const value = useMemo<NotificationContextValue>(
    () => ({
      unreadCount,
      items: items ?? [],
      activeTab,
      loading,
      refreshing,
      loadError,
      actionLoading,
      actionError,
      setActiveTab,
      fetchItems,
      markAsRead,
      markBulkAsRead,
      clearActionError,
      registerPage,
      unregisterPage,
    }),
    [
      unreadCount,
      items,
      activeTab,
      loading,
      refreshing,
      loadError,
      actionLoading,
      actionError,
      setActiveTab,
      fetchItems,
      markAsRead,
      markBulkAsRead,
      clearActionError,
      registerPage,
      unregisterPage,
    ],
  )

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotification(): NotificationContextValue {
  const ctx = useContext(NotificationContext)
  if (!ctx) {
    throw new Error('useNotification must be used within NotificationProvider')
  }
  return ctx
}
