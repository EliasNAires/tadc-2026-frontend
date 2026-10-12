import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDateTime } from '@/lib/datetime'
import { ArrowRight, Calendar, MapPin, Users, Vote } from 'lucide-react'

interface ActivityCardProps {
  externalId: string
  title: string
  scheduledAt: string
  locationName: string
  status: string
  role?: 'ORGANIZER' | 'PARTICIPANT'
  openVotingExternalId?: string | null
  participantsCount?: number
  maxParticipants?: number
  organizerUsername?: string
  activityType?: string
}

export function ActivityCard({
  externalId,
  title,
  scheduledAt,
  locationName,
  status,
  role,
  openVotingExternalId,
  participantsCount,
  maxParticipants,
  organizerUsername,
  activityType,
}: ActivityCardProps) {
  const roleLabel = role === 'ORGANIZER' ? 'Organizo' : role === 'PARTICIPANT' ? 'Participo' : null

  const activityTypeLabel =
    activityType === 'AIRE_LIBRE'
      ? 'Aire libre'
      : activityType === 'TECHADA'
        ? 'Techada'
        : activityType === 'MIXTA'
          ? 'Mixta'
          : activityType

  return (
    <Link
      to={`/activities/${externalId}`}
      className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md active:scale-[0.99] cursor-pointer"
    >
      <div className="space-y-3">
        {/* Top Badges Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            {roleLabel ? (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {roleLabel}
              </span>
            ) : null}
            {activityTypeLabel ? (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {activityTypeLabel}
              </span>
            ) : null}
          </div>

          {openVotingExternalId ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 animate-pulse">
              <Vote className="h-3.5 w-3.5" />
              Votación abierta
            </span>
          ) : participantsCount !== undefined && maxParticipants !== undefined ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {participantsCount}/{maxParticipants}
            </span>
          ) : null}
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-brand-navy transition-colors group-hover:text-primary">
          {title}
        </h3>

        {/* Details */}
        <div className="space-y-1.5 text-xs font-medium text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{formatDateTime(scheduledAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="truncate">{locationName}</span>
          </div>
          {organizerUsername ? (
            <p className="pt-0.5 text-[11px] text-slate-500">
              Organizado por{' '}
              <strong className="font-semibold text-slate-700">{organizerUsername}</strong>
            </p>
          ) : null}
        </div>
      </div>

      {/* Footer link line */}
      <div className="mt-4 flex items-center justify-end border-t border-border/60 pt-3">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:underline">
          Ver detalle
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  )
}
