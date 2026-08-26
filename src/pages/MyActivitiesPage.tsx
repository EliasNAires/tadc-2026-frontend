import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge, statusLabel } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage, getMyActivities } from '@/lib/api'
import {
  addMonths,
  formatTimeHm,
  monthLabel,
  sameDay,
  startOfMonth,
} from '@/lib/datetime'
import { cn } from '@/lib/utils'
import type { MyActivityItem } from '@/lib/types'

type RoleFilter = 'all' | 'organizer' | 'participant'

function roleLabel(role: MyActivityItem['role']): string {
  return role === 'ORGANIZER' ? 'Organizo' : 'Participo'
}

function buildCalendarCells(month: Date) {
  const first = startOfMonth(month)
  const startOffset = (first.getDay() + 6) % 7 // Monday = 0
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells: Array<{ date: Date; inMonth: boolean }> = []

  for (let i = 0; i < startOffset; i++) {
    const d = new Date(month.getFullYear(), month.getMonth(), 1 - (startOffset - i))
    cells.push({ date: d, inMonth: false })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(month.getFullYear(), month.getMonth(), day), inMonth: true })
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!.date
    const next = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1)
    cells.push({ date: next, inMonth: false })
  }
  return cells
}

export function MyActivitiesPage() {
  const [filter, setFilter] = useState<RoleFilter>('all')
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [items, setItems] = useState<MyActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const today = useMemo(() => new Date(), [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getMyActivities(filter)
        if (!cancelled) setItems(data.items)
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'No se pudieron cargar tus actividades'))
          setItems([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [filter])

  const cells = useMemo(() => buildCalendarCells(month), [month])

  const byDay = useMemo(() => {
    const map = new Map<string, MyActivityItem[]>()
    for (const item of items) {
      const d = new Date(item.scheduledAt)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return map
  }, [items])

  function dayKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Mis actividades</h1>
          <p className="text-muted-foreground">Tu calendario de actividades en PlanCast.</p>
        </div>
        <Link
          to="/activities/new"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Crear actividad
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por rol">
          {(
            [
              ['all', 'Todas'],
              ['organizer', 'Organizo'],
              ['participant', 'Participo'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-pressed={filter === value}
              className={cn(
                'rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
                filter === value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted',
              )}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card p-4" aria-label="Calendario">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Mes anterior"
              onClick={() => setMonth((m) => addMonths(m, -1))}
            >
              ‹
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMonth(startOfMonth(new Date()))}
            >
              Hoy
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Mes siguiente"
              onClick={() => setMonth((m) => addMonths(m, 1))}
            >
              ›
            </Button>
          </div>
          <h2 className="text-lg font-semibold capitalize text-brand-navy">{monthLabel(month)}</h2>
          <div className="w-24" />
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Cargando…</p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {cells.map(({ date, inMonth }) => {
              const events = byDay.get(dayKey(date)) ?? []
              const isToday = sameDay(date, today)
              return (
                <div
                  key={date.toISOString()}
                  className={cn(
                    'min-h-24 rounded-md border border-border/70 p-1.5',
                    !inMonth && 'bg-muted/30 text-muted-foreground',
                    isToday && 'border-primary bg-primary/5',
                  )}
                >
                  <span className="text-xs font-semibold">{date.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {events.map((ev) => {
                      const href = ev.openVotingExternalId
                        ? `/votings/${ev.openVotingExternalId}`
                        : `/activities/${ev.externalId}`
                      return (
                        <Link
                          key={ev.externalId}
                          to={href}
                          className={cn(
                            'block rounded px-1 py-0.5 text-[10px] leading-tight hover:bg-muted',
                            ev.role === 'ORGANIZER' ? 'text-brand-blue' : 'text-foreground',
                          )}
                          title={`${ev.title} — ${roleLabel(ev.role)} · ${statusLabel(ev.status)}`}
                        >
                          <span className="font-semibold">
                            {formatTimeHm(ev.scheduledAt)} {ev.title}
                          </span>
                          <span className="block text-muted-foreground">
                            {roleLabel(ev.role)} · {statusLabel(ev.status)}
                            {ev.openVotingExternalId ? ' · Votar' : ''}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {!loading && !error && items.length > 0 ? (
        <ul className="space-y-2 sm:hidden">
          {items.map((ev) => (
            <li key={ev.externalId}>
              <Link
                to={
                  ev.openVotingExternalId
                    ? `/votings/${ev.openVotingExternalId}`
                    : `/activities/${ev.externalId}`
                }
                className="flex flex-col gap-1 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex items-center gap-2">
                  <StatusBadge status={ev.status} />
                  <span className="text-xs font-medium text-muted-foreground">
                    {roleLabel(ev.role)}
                  </span>
                  {ev.openVotingExternalId ? (
                    <span className="text-xs font-semibold text-primary">Votar</span>
                  ) : null}
                </div>
                <span className="font-semibold text-brand-navy">{ev.title}</span>
                <span className="text-xs text-muted-foreground">{ev.locationName}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
