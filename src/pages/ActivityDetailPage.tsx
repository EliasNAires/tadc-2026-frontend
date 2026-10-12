import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { ActivityActions } from '@/components/activity-detail/ActivityActions'
import { ActivityCapacityCard } from '@/components/activity-detail/ActivityCapacityCard'
import { ActivityDeadlinesCard } from '@/components/activity-detail/ActivityDeadlinesCard'
import { ActivityHero } from '@/components/activity-detail/ActivityHero'
import { ActivityVotingCard } from '@/components/activity-detail/ActivityVotingCard'
import { ActivityWeatherCard } from '@/components/activity-detail/ActivityWeatherCard'
import { useActivityDetail } from '@/hooks/useActivityDetail'
import { AlertTriangle } from 'lucide-react'

export function ActivityDetailPage() {
  const { externalId = '' } = useParams<{ externalId: string }>()
  const { user, isAuthenticated, isAdmin } = useAuth()

  const {
    activity,
    weather,
    weatherError,
    openVoting,
    loading,
    refreshing,
    error,
    actionError,
    busy,
    isParticipant,
    handleJoin,
    handleLeave,
    handleCancel,
    handleAddManualOption,
  } = useActivityDetail(externalId)

  const isOrganizer = Boolean(
    user?.id &&
    activity?.organizerId &&
    activity.organizerId.toLowerCase() === user.id.toLowerCase(),
  )

  const canEdit =
    (isOrganizer || isAdmin) &&
    !openVoting &&
    activity?.status !== 'CANCELADA' &&
    activity?.status !== 'FINALIZADA'

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="animate-pulse text-sm font-medium text-slate-600">
          Cargando detalle de la actividad…
        </p>
      </div>
    )
  }

  if (error || !activity) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center shadow-xs">
        <AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
        <p className="text-sm font-medium text-destructive" role="alert">
          {error ?? 'Actividad no encontrada'}
        </p>
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Volver a explorar
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Header with Metadata & Action Buttons */}
      <ActivityHero activity={activity} refreshing={refreshing}>
        <ActivityActions
          externalId={externalId}
          status={activity.status}
          isOrganizer={isOrganizer}
          canEdit={canEdit}
          isParticipant={isParticipant}
          isAuthenticated={isAuthenticated}
          busy={busy}
          actionError={actionError}
          onJoin={handleJoin}
          onLeave={handleLeave}
          onCancel={handleCancel}
        />
      </ActivityHero>

      {/* Main Grid: Left Details & Deadlines, Right Weather & Open Voting */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          <ActivityCapacityCard
            participantsCount={activity.participantsCount}
            minParticipants={activity.minParticipants}
            maxParticipants={activity.maxParticipants}
            requiredQuorum={activity.requiredQuorum}
          />

          <ActivityDeadlinesCard
            scheduledAt={activity.scheduledAt}
            joinClosesHoursBefore={activity.joinClosesHoursBefore}
            leaveClosesHoursBefore={activity.leaveClosesHoursBefore}
            votingClosesHoursBefore={activity.votingClosesHoursBefore}
            requiredQuorum={activity.requiredQuorum}
          />
        </div>

        {/* Right Column (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          <ActivityWeatherCard
            weather={weather}
            weatherError={weatherError}
            minTemperature={activity.minTemperature}
            maxTemperature={activity.maxTemperature}
            maxRainProbability={activity.maxRainProbability}
            maxWindSpeed={activity.maxWindSpeed}
            warningAnticipation={activity.warningAnticipation}
          />

          {openVoting ? (
            <ActivityVotingCard
              openVoting={openVoting}
              activity={activity}
              isOrganizer={isOrganizer}
              onAddManualOption={handleAddManualOption}
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
