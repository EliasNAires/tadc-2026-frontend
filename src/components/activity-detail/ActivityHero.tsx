import type { ReactNode } from 'react'
import { RefreshingIndicator } from '@/components/RefreshingIndicator'
import { StatusBadge } from '@/components/StatusBadge'
import { formatActivityType } from '@/lib/activityTypes'
import { formatDateTime } from '@/lib/datetime'
import type { ActivityDetail } from '@/lib/types'
import { Building, Calendar, Compass, MapPin, Sparkles, Trees, User } from 'lucide-react'

function getActivityTypeIcon(type: string) {
  switch (type) {
    case 'AIRE_LIBRE':
      return <Trees className="h-4 w-4 text-emerald-600" />
    case 'TECHADA':
      return <Building className="h-4 w-4 text-indigo-600" />
    case 'MIXTA':
      return <Compass className="h-4 w-4 text-sky-600" />
    default:
      return <Sparkles className="h-4 w-4 text-primary" />
  }
}

interface ActivityHeroProps {
  activity: ActivityDetail
  refreshing?: boolean
  children?: ReactNode
}

export function ActivityHero({ activity, refreshing = false, children }: ActivityHeroProps) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-xs md:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4 lg:max-w-2xl">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activity.status} />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
              {getActivityTypeIcon(activity.activityType)}
              <span>{formatActivityType(activity.activityType)}</span>
            </div>
            <RefreshingIndicator active={refreshing} />
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl md:text-4xl">
              {activity.title}
            </h1>
            {activity.description ? (
              <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                {activity.description}
              </p>
            ) : null}
          </div>

          {/* Quick Metadata Pills Grid */}
          <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold text-slate-800">
              <Calendar className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">{formatDateTime(activity.scheduledAt)}</span>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold text-slate-800">
              <MapPin className="h-4 w-4 shrink-0 text-rose-500" />
              <span className="truncate">{activity.locationName}</span>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-xs font-semibold text-slate-800 sm:col-span-2">
              <User className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                Organizado por{' '}
                <span className="font-bold text-slate-900">{activity.organizerUsername}</span>
              </span>
            </div>
          </div>
        </div>

        {children}
      </div>
    </section>
  )
}
