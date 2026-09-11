import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/auth/AuthProvider'
import {
  getApiErrorMessage,
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead as markNotificationAsReadApi,
  markNotificationsAsReadBulk as markNotificationsAsReadBulkApi,
} from '@/lib/api'
import type { NotificationItem } from '@/lib/types'

export type FilterTab = 'unread' | 'read'

type NotificationContextValue = {
  unreadCount: number
  items: NotificationItem[]
  activeTab: FilterTab
  loading: boolean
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
  const { token, isAuthenticated } = useAuth()
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [activeTab, setActiveTab] = useState<FilterTab>('unread')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPageMounted, setIsPageMounted] = useState(false)
  const [reloadTrigger, setReloadTrigger] = useState(0)

  const registerPage = useCallback(() => {
    setIsPageMounted(true)
  }, [])

  const unregisterPage = useCallback(() => {
    setIsPageMounted(false)
  }, [])

  const clearActionError = useCallback(() => {
    setActionError(null)
  }, [])

  const fetchItems = useCallback(() => {
    setReloadTrigger((k) => k + 1)
  }, [])

  // Limpiar estado en logout o desautenticación
  useEffect(() => {
    if (!token || !isAuthenticated) {
      setUnreadCount(0)
      setItems([])
      setLoadError(null)
      setActionError(null)
      setLoading(false)
    }
  }, [token, isAuthenticated])

  // Polling unificado y carga de datos
  useEffect(() => {
    let cancelled = false
    if (!token || !isAuthenticated) {
      return
    }

    const poll = async (isBackground = false) => {
      if (isPageMounted) {
        if (!isBackground) {
          setLoading(true)
          setLoadError(null)
          setActionError(null)
        }
        try {
          const isRead = activeTab === 'read'
          const res = await getNotifications(isRead)
          if (cancelled) return
          setItems(res.items)

          if (activeTab === 'unread') {
            setUnreadCount(res.items.length)
          } else {
            const countRes = await getUnreadNotificationsCount()
            if (!cancelled) setUnreadCount(countRes.unreadCount)
          }
        } catch (err) {
          if (cancelled) return
          if (!isBackground) {
            setLoadError(getApiErrorMessage(err, 'No se pudieron cargar las notificaciones.'))
            setItems([])
          }
        } finally {
          if (!cancelled && !isBackground) {
            setLoading(false)
          }
        }
      } else {
        // Solo unread-count para el badge global
        try {
          const countRes = await getUnreadNotificationsCount()
          if (!cancelled) setUnreadCount(countRes.unreadCount)
        } catch {
          // En background no bloqueamos la interfaz
        }
      }
    }

    // Carga inicial al montar o cambiar dependencias
    void poll(false)

    // Polling cada 30 segundos
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void poll(true)
      }
    }, 30000)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void poll(true)
      }
    }
    const handleFocus = () => {
      void poll(true)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)

    return () => {
      cancelled = true
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [token, isAuthenticated, activeTab, isPageMounted, reloadTrigger])

  const markAsRead = useCallback(
    async (externalId: string) => {
      setActionLoading(true)
      setActionError(null)
      try {
        await markNotificationAsReadApi(externalId)
        if (activeTab === 'unread') {
          setItems((prev) => prev.filter((i) => i.externalId !== externalId))
          setUnreadCount((prev) => Math.max(0, prev - 1))
        } else {
          setItems((prev) =>
            prev.map((i) => (i.externalId === externalId ? { ...i, read: true } : i))
          )
        }
      } catch (err) {
        setActionError(getApiErrorMessage(err, 'No se pudo marcar la notificación como leída.'))
        throw err
      } finally {
        setActionLoading(false)
      }
    },
    [activeTab]
  )

  const markBulkAsRead = useCallback(
    async (externalIds: string[]) => {
      if (externalIds.length === 0) return
      const idsSet = new Set(externalIds)
      setActionLoading(true)
      setActionError(null)
      try {
        await markNotificationsAsReadBulkApi(externalIds)
        if (activeTab === 'unread') {
          setItems((prev) => prev.filter((i) => !idsSet.has(i.externalId)))
          setUnreadCount((prev) => Math.max(0, prev - externalIds.length))
        } else {
          setItems((prev) =>
            prev.map((i) => (idsSet.has(i.externalId) ? { ...i, read: true } : i))
          )
        }
      } catch (err) {
        setActionError(
          getApiErrorMessage(err, 'No se pudieron marcar las notificaciones seleccionadas.')
        )
        throw err
      } finally {
        setActionLoading(false)
      }
    },
    [activeTab]
  )

  const effectiveCount = isAuthenticated ? unreadCount : 0

  const value = useMemo<NotificationContextValue>(
    () => ({
      unreadCount: effectiveCount,
      items,
      activeTab,
      loading,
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
      effectiveCount,
      items,
      activeTab,
      loading,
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
    ]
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
