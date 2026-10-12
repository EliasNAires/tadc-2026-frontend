import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markNotificationsAsReadBulk,
} from '@/lib/api'
import { queryKeys } from '@/lib/queryKeys'

const POLL_INTERVAL_MS = 30_000

export function useUnreadCount(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: getUnreadNotificationsCount,
    enabled,
    refetchInterval: POLL_INTERVAL_MS,
  })
}

export function useNotifications(read: boolean, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.notifications(read),
    queryFn: () => getNotifications(read),
    enabled,
    refetchInterval: POLL_INTERVAL_MS,
  })
}

export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (externalId: string) => markNotificationAsRead(externalId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notificationsAll }),
  })
}

export function useMarkNotificationsAsReadBulk() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (externalIds: string[]) => markNotificationsAsReadBulk(externalIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notificationsAll }),
  })
}
