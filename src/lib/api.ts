import axios from 'axios'
import { apiClient } from '@/lib/apiClient'
import type {
  ActivityDetail,
  ActivitySummary,
  AdminStatistics,
  ApiErrorBody,
  HttpClientStatusHistory,
  CastVoteResponse,
  CreateActivityBody,
  JoinPreview,
  MarkNotificationReadResponse,
  MarkNotificationsReadResponse,
  MyActivitiesResponse,
  NotificationsResponse,
  OpenVoting,
  PageResponse,
  ReschedulingOptionResult,
  Role,
  TokenResponse,
  UnreadCountResponse,
  UserResponse,
  VotingDetail,
  VotingResults,
  WeatherForecast,
  WeatherProviderPreference,
  WeatherProviderPreferenceResponse,
} from '@/lib/types'

export function getApiErrorMessage(error: unknown, fallback = 'Ocurrió un error'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined
    if (data?.message) return data.message
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined
    return data?.code
  }
  return undefined
}

export async function loginRequest(email: string, password: string): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/api/auth/login', { email, password })
  return data
}

/**
 * Alta de usuario (ADR-039): el endpoint es `signup` y el body solo lleva email y contraseña.
 * `phone` se manda cuando el usuario lo completa, pero hoy el backend lo descarta: no forma
 * parte de `SignupRequest` y todavía no hay endpoint de perfil para cargarlo.
 */
export async function signupRequest(body: {
  email: string
  password: string
  phone?: string
}): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/api/auth/signup', body)
  return data
}

export async function searchActivities(
  params: {
    type?: string
    location?: string
    date?: string
    page?: number
    size?: number
  },
  headers?: Record<string, string>,
  signal?: AbortSignal,
): Promise<PageResponse<ActivitySummary>> {
  const { data } = await apiClient.get<PageResponse<ActivitySummary>>('/api/activities', {
    headers,
    signal,
    params: {
      type: params.type || undefined,
      location: params.location || undefined,
      date: params.date || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
    },
  })
  return data
}

export async function createActivity(body: CreateActivityBody): Promise<ActivityDetail> {
  const { data } = await apiClient.post<ActivityDetail>('/api/activities', body)
  return data
}

export async function updateActivity(
  externalId: string,
  body: CreateActivityBody,
): Promise<ActivityDetail> {
  const { data } = await apiClient.put<ActivityDetail>(`/api/activities/${externalId}`, body)
  return data
}

export async function getActivity(externalId: string): Promise<ActivityDetail> {
  const { data } = await apiClient.get<ActivityDetail>(`/api/activities/${externalId}`)
  return data
}

export async function cancelActivity(
  externalId: string,
): Promise<{ externalId: string; status: string }> {
  const { data } = await apiClient.post<{ externalId: string; status: string }>(
    `/api/activities/${externalId}/cancel`,
  )
  return data
}

export async function getJoinPreview(externalId: string): Promise<JoinPreview> {
  const { data } = await apiClient.get<JoinPreview>(`/api/activities/${externalId}/join`)
  return data
}

export async function joinActivity(externalId: string): Promise<unknown> {
  const { data } = await apiClient.post(`/api/activities/${externalId}/participants`)
  return data
}

export async function leaveActivity(externalId: string): Promise<void> {
  await apiClient.delete(`/api/activities/${externalId}/participants/me`)
}

export async function getActivityWeather(externalId: string): Promise<WeatherForecast> {
  const { data } = await apiClient.get<WeatherForecast>(`/api/activities/${externalId}/weather`)
  return data
}

export async function getMyActivities(
  filter: 'all' | 'organizer' | 'participant' = 'all',
): Promise<MyActivitiesResponse> {
  const { data } = await apiClient.get<MyActivitiesResponse>('/api/users/me/activities', {
    params: { filter },
  })
  return data
}

export async function getOpenVoting(activityExternalId: string): Promise<OpenVoting | null> {
  try {
    const { data } = await apiClient.get<OpenVoting>('/api/votings/open', {
      params: { activity: activityExternalId },
    })
    return data
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null
    }
    throw err
  }
}

export async function addReschedulingOption(
  activityExternalId: string,
  proposedAt: string,
): Promise<ReschedulingOptionResult> {
  const { data } = await apiClient.post<ReschedulingOptionResult>(
    `/api/activities/${activityExternalId}/rescheduling-options`,
    { proposedAt },
  )
  return data
}

export async function getVotingDetail(externalId: string): Promise<VotingDetail> {
  const { data } = await apiClient.get<VotingDetail>(`/api/votings/${externalId}`)
  return data
}

export async function castVote(
  votingExternalId: string,
  optionExternalId: string,
): Promise<CastVoteResponse> {
  const { data } = await apiClient.post<CastVoteResponse>(
    `/api/votings/${votingExternalId}/votes`,
    {
      optionExternalId,
    },
  )
  return data
}

export async function getVotingResults(votingExternalId: string): Promise<VotingResults> {
  const { data } = await apiClient.get<VotingResults>(`/api/votings/${votingExternalId}/results`)
  return data
}

export async function getAdminStatistics(): Promise<AdminStatistics> {
  const { data } = await apiClient.get<AdminStatistics>('/api/admin/statistics')
  return data
}

export async function getHttpClientStatusHistory(): Promise<HttpClientStatusHistory> {
  const { data } = await apiClient.get<HttpClientStatusHistory>(
    '/api/admin/weather-providers/history',
  )
  return data
}

export async function listAdminUsers(params: {
  q?: string
  role?: Role
  page?: number
  size?: number
}): Promise<PageResponse<UserResponse>> {
  const { data } = await apiClient.get<PageResponse<UserResponse>>('/api/admin/users', {
    params: {
      q: params.q || undefined,
      role: params.role,
      page: params.page ?? 0,
      size: params.size ?? 20,
    },
  })
  return data
}

export async function assignUserRole(id: string, role: Role): Promise<UserResponse> {
  const { data } = await apiClient.patch<UserResponse>(`/api/admin/users/${id}/role`, { role })
  return data
}

export async function getNotifications(read = false): Promise<NotificationsResponse> {
  const { data } = await apiClient.get<NotificationsResponse>('/api/users/me/notifications', {
    params: { read },
  })
  return data
}

export async function getUnreadNotificationsCount(): Promise<UnreadCountResponse> {
  const { data } = await apiClient.get<UnreadCountResponse>(
    '/api/users/me/notifications/unread-count',
  )
  return data
}

export async function markNotificationAsRead(
  externalId: string,
): Promise<MarkNotificationReadResponse> {
  const { data } = await apiClient.patch<MarkNotificationReadResponse>(
    `/api/users/me/notifications/${externalId}/read`,
  )
  return data
}

export async function markNotificationsAsReadBulk(
  externalIds: string[],
): Promise<MarkNotificationsReadResponse> {
  const { data } = await apiClient.post<MarkNotificationsReadResponse>(
    '/api/users/me/notifications/read',
    { externalIds },
  )
  return data
}

/** F-029: preferencia de proveedor de clima del usuario autenticado. */
export async function getWeatherProviderPreference(): Promise<WeatherProviderPreferenceResponse> {
  const { data } = await apiClient.get<WeatherProviderPreferenceResponse>(
    '/api/users/me/weather-provider',
  )
  return data
}

export async function updateWeatherProviderPreference(
  provider: WeatherProviderPreference,
): Promise<WeatherProviderPreferenceResponse> {
  const { data } = await apiClient.put<WeatherProviderPreferenceResponse>(
    '/api/users/me/weather-provider',
    { provider },
  )
  return data
}
