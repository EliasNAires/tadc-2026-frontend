import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Clock,
  CloudRain,
  Pencil,
  Vote,
  Bell,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/datetime'
import { cn } from '@/lib/utils'
import type { NotificationItem, NotificationType } from '@/lib/types'

type NotificationItemCardProps = {
  notification: NotificationItem
  selected: boolean
  onToggleSelect: (externalId: string) => void
  onMarkAsRead: (externalId: string) => void
  disabled?: boolean
}

function getNotificationConfig(type: NotificationType) {
  switch (type) {
    case 'STARTING_SOON':
      return {
        icon: Clock,
        iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
        badgeLabel: 'Próxima',
      }
    case 'RESCHEDULED':
      return {
        icon: CalendarClock,
        iconBg: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400',
        badgeLabel: 'Reprogramada',
      }
    case 'MAINTAINED':
      return {
        icon: CalendarCheck,
        iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400',
        badgeLabel: 'Mantenida',
      }
    case 'CANCELLED':
      return {
        icon: CalendarX,
        iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400',
        badgeLabel: 'Cancelada',
      }
    case 'UNFAVORABLE_WEATHER':
      return {
        icon: CloudRain,
        iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400',
        badgeLabel: 'Alerta clima',
      }
    case 'VOTING_OPENED':
      return {
        icon: Vote,
        iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400',
        badgeLabel: 'Votación',
      }
    case 'UPDATED':
      return {
        icon: Pencil,
        iconBg: 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400',
        badgeLabel: 'Modificada',
      }
    default:
      return {
        icon: Bell,
        iconBg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        badgeLabel: 'Aviso',
      }
  }
}

export function NotificationItemCard({
  notification,
  selected,
  onToggleSelect,
  onMarkAsRead,
  disabled,
}: NotificationItemCardProps) {
  const config = getNotificationConfig(notification.type)
  const IconComponent = config.icon

  return (
    <div
      className={cn(
        'group flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between',
        notification.read
          ? 'border-border bg-card text-muted-foreground'
          : 'border-primary/25 bg-primary/5 text-foreground shadow-xs',
        selected && 'ring-2 ring-primary/40 border-primary',
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {!notification.read && (
          <div className="pt-0.5">
            <input
              type="checkbox"
              checked={selected}
              disabled={disabled}
              onChange={() => onToggleSelect(notification.externalId)}
              aria-label={`Seleccionar notificación: ${notification.title}`}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
            />
          </div>
        )}

        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            config.iconBg,
          )}
        >
          <IconComponent className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={cn(
                'text-sm',
                notification.read
                  ? 'font-medium text-foreground/80'
                  : 'font-semibold text-brand-navy',
              )}
            >
              {notification.activityTitle || notification.title}
            </h3>
            <span
              className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium',
                config.iconBg,
              )}
            >
              {config.badgeLabel}
            </span>
            {!notification.read && (
              <span className="inline-flex h-2 w-2 rounded-full bg-primary" title="No leída" />
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {notification.activityTitle ? (
              <span className="font-medium text-foreground/70 mr-1.5">{notification.title} •</span>
            ) : null}
            {formatDateTime(notification.createdAt)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-7 sm:pl-0 shrink-0">
        {!notification.read && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onMarkAsRead(notification.externalId)}
            className="h-8 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Marcar leída
          </Button>
        )}

        {notification.cta === 'VIEW_ACTIVITY' && notification.activityExternalId && (
          <Link
            to={`/activities/${notification.activityExternalId}`}
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Ver actividad
          </Link>
        )}

        {notification.cta === 'VOTE' && notification.votingExternalId && (
          <Link
            to={`/votings/${notification.votingExternalId}`}
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Ir a votar
          </Link>
        )}
      </div>
    </div>
  )
}
