import type { Role } from '@/lib/types'

export type ActivitySearchParams = {
  type: string
  location: string
  date: string
  page: number
  size: number
}

export type MyActivitiesRole = 'all' | 'organizer' | 'participant'

export type AdminUsersParams = {
  q: string
  role?: Role
  page: number
  size: number
}

export const queryKeys = {
  activities: ['activities'] as const,
  activitySearch: ['activities', 'search'] as const,
  searchActivities: (params: ActivitySearchParams) => ['activities', 'search', params] as const,
  activity: (externalId: string) => ['activities', externalId] as const,
  activityWeather: (externalId: string) => ['activities', externalId, 'weather'] as const,
  openVoting: (externalId: string) => ['activities', externalId, 'openVoting'] as const,
  joinPreview: (externalId: string) => ['activities', externalId, 'joinPreview'] as const,
  myActivitiesAll: ['me', 'activities'] as const,
  myActivities: (role: MyActivitiesRole) => ['me', 'activities', role] as const,
  voting: (externalId: string) => ['votings', externalId] as const,
  votingResults: (externalId: string) => ['votings', externalId, 'results'] as const,
  notificationsAll: ['me', 'notifications'] as const,
  notifications: (read: boolean) => ['me', 'notifications', read] as const,
  unreadCount: ['me', 'notifications', 'unreadCount'] as const,
  adminStatistics: ['admin', 'statistics'] as const,
  httpClientStatusHistory: ['admin', 'weather-providers', 'history'] as const,
  adminUsersAll: ['admin', 'users'] as const,
  adminUsers: (params: AdminUsersParams) => ['admin', 'users', params] as const,
}
