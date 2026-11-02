export type ApiErrorBody = {
  code?: string
  message?: string
}

export type Role = 'USER' | 'ADMIN'

export type ActivityStatus =
  'PROPUESTA' | 'CONFIRMADA' | 'REPROGRAMADA' | 'CANCELADA' | 'FINALIZADA'

export type WeatherSource = 'CACHE' | 'OPEN_METEO' | 'OPENWEATHERMAP' | 'VISUALCROSSING' | 'LEGACY'

/** F-029: proveedor de clima que la aplicación usa para el usuario. `CURRENT` por defecto (ADR-048). */
export type WeatherProviderPreference = 'CURRENT' | 'LEGACY'

export type WeatherProviderPreferenceResponse = {
  provider: WeatherProviderPreference
}

export type AdminStatistics = {
  activitiesTotal: number
  activitiesActiveToday: number
  usersTotal: number
  rescheduledLast7d: number
  byStatus: Record<ActivityStatus, number>
  weatherObservationsTotal: number
  weatherObservationsCached: number
  weatherByProvider: Record<'OPEN_METEO' | 'OPENWEATHERMAP' | 'VISUALCROSSING' | 'LEGACY', number>
  notificationsTotal: number
  httpClients: HttpClientStatistics[]
  weatherCaches: {
    current: WeatherCacheRatio
    legacy: WeatherCacheRatio
  }
}

export type HttpCircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export type HttpClientAvailability = 'OK' | 'DEGRADED' | 'DOWN'

export type HttpClientStatistics = {
  name: string
  circuitBreaker: HttpCircuitState
  status: HttpClientAvailability
  errors: number
}

export type WeatherCacheRatio = {
  cacheHitRatio: number
}

export type HttpClientStatusPoint = {
  at: string
  client: string
  circuitBreaker: HttpCircuitState
  status: HttpClientAvailability
}

export type HttpClientStatusHistory = {
  points: HttpClientStatusPoint[]
}

/** ADR-039 / ADR-038: el usuario se identifica por `id` (UUID) y el rol reemplaza al flag `admin`. */
export type UserResponse = {
  id: string
  username: string
  email: string
  role: Role
}

export type TokenResponse = {
  token: string
  tokenType: string
  user: UserResponse
}

export type ActivitySummary = {
  externalId: string
  title: string
  scheduledAt: string
  locationName: string
  status: string
  participantsCount: number
  maxParticipants: number
  activityType?: string
  organizerUsername?: string
}

export type PageResponse<T> = {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  total?: number
}

export type VotingOptionSummary = {
  externalId: string
  proposedAt: string
  source: string
}

export type OpenVoting = {
  externalId: string
  activityExternalId: string
  status: string
  openedAt: string
  closesAt: string
  requiredQuorum: number
  options: VotingOptionSummary[]
}

export type ReschedulingOptionResult = {
  votingExternalId: string
  option: VotingOptionSummary
}

export type ActivityDetail = {
  externalId: string
  title: string
  description: string
  activityType: string
  locationName: string
  latitude: number
  longitude: number
  scheduledAt: string
  minParticipants: number
  maxParticipants: number
  status: string
  warningAnticipation: string
  joinClosesHoursBefore: number
  leaveClosesHoursBefore: number
  votingClosesHoursBefore: number
  requiredQuorum: number
  maxRainProbability: number
  minTemperature: number
  maxTemperature: number
  maxWindSpeed: number
  maxDaysAfter: number
  allowedFrom: string
  allowedTo: string
  organizerId: string
  organizerUsername: string
  participantsCount: number
  currentUserParticipant: boolean
  createdAt: string
  updatedAt: string
}

export type CreateActivityBody = {
  title: string
  description: string
  activityType: string
  locationName: string
  latitude: number
  longitude: number
  scheduledAt: string
  minParticipants: number
  maxParticipants: number
  warningAnticipation: string
  joinClosesHoursBefore: number
  leaveClosesHoursBefore: number
  votingClosesHoursBefore: number
  requiredQuorum: number
  maxRainProbability: number
  minTemperature: number
  maxTemperature: number
  maxWindSpeed: number
  maxDaysAfter: number
  allowedFrom: string
  allowedTo: string
}

export type JoinPreview = {
  externalId: string
  title: string
  scheduledAt: string
  locationName: string
  status: string
  participantsCount: number
  maxParticipants: number
  joinClosesHoursBefore: number
  leaveClosesHoursBefore: number
}

export type WeatherForecast = {
  activityExternalId: string
  forecastFor: string
  rainProbability: number
  temperature: number
  windSpeed: number
  evaluation: string
}

export type MyActivityItem = {
  externalId: string
  title: string
  scheduledAt: string
  locationName: string
  status: string
  role: 'ORGANIZER' | 'PARTICIPANT'
  openVotingExternalId: string | null
}

export type MyActivitiesResponse = {
  items: MyActivityItem[]
}

export type VotingOptionDetail = {
  externalId: string
  proposedAt: string
  source: string
  votesCount: number
}

export type VotingDetail = {
  externalId: string
  activityExternalId: string
  status: string
  openedAt: string
  closesAt: string
  requiredQuorum: number
  options: VotingOptionDetail[]
  currentUserOptionExternalId: string | null
  winnerOptionExternalId?: string | null
}

export type CastVoteResponse = {
  externalId: string
  votingExternalId: string
  optionExternalId: string
  createdAt: string
  updatedAt?: string
}

export type VotingResultOption = {
  externalId: string
  proposedAt: string
  votesCount: number
}

export type VotingResults = {
  votingExternalId: string
  status: string
  options: VotingResultOption[]
  winnerOptionExternalId: string | null
}

export type NotificationType =
  | 'STARTING_SOON'
  | 'RESCHEDULED'
  | 'MAINTAINED'
  | 'CANCELLED'
  | 'UNFAVORABLE_WEATHER'
  | 'VOTING_OPENED'
  | 'UPDATED'

export type NotificationCta = 'VIEW_ACTIVITY' | 'VOTE' | null

export type NotificationItem = {
  externalId: string
  type: NotificationType
  read: boolean
  createdAt: string
  activityExternalId: string | null
  votingExternalId: string | null
  title: string
  activityTitle?: string | null
  cta: NotificationCta
}

export type NotificationsResponse = {
  items: NotificationItem[]
}

export type UnreadCountResponse = {
  unreadCount: number
}

export type MarkNotificationReadResponse = {
  externalId: string
  read: boolean
}

export type MarkNotificationsReadResponse = {
  updated: number
}

export type MarkNotificationsReadBody = {
  externalIds: string[]
}
