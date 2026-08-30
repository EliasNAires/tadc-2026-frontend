import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge, statusLabel } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage, getMyActivities } from '@/lib/api'
import {
  addMonths,
  formatDateTime,
  formatTimeHm,
  monthLabel,
  sameDay,
  startOfMonth,
} from '@/lib/datetime'
import { cn } from '@/lib/utils'
import type { MyActivityItem } from '@/lib/types'

type ViewMode = 'calendar' | 'list'
type RoleFilter = 'all' | 'organizer' | 'participant'
type StatusFilter = 'active' | 'all' | 'PROPUESTA' | 'CONFIRMADA' | 'REPROGRAMADA' | 'CANCELADA' | 'FINALIZADA'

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
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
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
        const data = await getMyActivities(roleFilter)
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
  }, [roleFilter])

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter === 'active') {
        return item.status !== 'CANCELADA' && item.status !== 'FINALIZADA'
      }
      if (statusFilter === 'all') {
        return true
      }
      return item.status === statusFilter
    })
  }, [items, statusFilter])

  const sortedListItems = useMemo(() => {
    return [...filteredItems].sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    )
  }, [filteredItems])

  const cells = useMemo(() => buildCalendarCells(month), [month])

  const byDay = useMemo(() => {
    const map = new Map<string, MyActivityItem[]>()
    for (const item of filteredItems) {
      const d = new Date(item.scheduledAt)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return map
  }, [filteredItems])

  function dayKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Mis actividades</h1>
          <p className="text-muted-foreground">Tu calendario y lista de actividades en PlanCast.</p>
        </div>
        <Link
          to="/activities/new"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Crear actividad
        </Link>
      </div>

      {/* Control Bar: View Switcher & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          {/* View Mode Switcher */}
          <div className="flex rounded-md border border-border bg-muted p-1">
            <button
              type="button"
              className={cn(
                'rounded px-3 py-1 text-xs font-semibold transition-colors',
                viewMode === 'calendar'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              onClick={() => setViewMode('calendar')}
            >
              📅 Calendario
            </button>
            <button
              type="button"
              className={cn(
                'rounded px-3 py-1 text-xs font-semibold transition-colors',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              onClick={() => setViewMode('list')}
            >
              📋 Lista
            </button>
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-medium text-muted-foreground">Rol:</span>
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
                className={cn(
                  'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  roleFilter === value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted'
                )}
                onClick={() => setRoleFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="status-filter" className="font-medium text-muted-foreground">
              Estado:
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="active">Activas</option>
              <option value="all">Todas</option>
              <option value="PROPUESTA">Propuesta</option>
              <option value="CONFIRMADA">Confirmada</option>
              <option value="REPROGRAMADA">Reprogramada</option>
              <option value="CANCELADA">Cancelada</option>
              <option value="FINALIZADA">Finalizada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Cargando actividades…</p>
      ) : error ? (
        <p className="py-8 text-center text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : viewMode === 'calendar' ? (
        /* Calendar View */
        <section className="rounded-lg border border-border bg-card p-4 shadow-sm" aria-label="Calendario">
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
                    isToday && 'border-primary bg-primary/5'
                  )}
                >
                  <span className="text-xs font-semibold">{date.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {events.map((ev) => {
                      return (
                        <Link
                          key={ev.externalId}
                          to={`/activities/${ev.externalId}`}
                          className={cn(
                            'block rounded px-1 py-0.5 text-[10px] leading-tight hover:bg-muted',
                            ev.role === 'ORGANIZER' ? 'text-brand-blue' : 'text-foreground'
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
        </section>
      ) : (
        /* List View */
        <section aria-label="Lista de actividades" className="space-y-3">
          {sortedListItems.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">
                No se encontraron actividades con los filtros seleccionados.
              </p>
              {statusFilter !== 'all' || roleFilter !== 'all' ? (
                <Button
                  type="button"
                  variant="link"
                  className="mt-2 text-xs"
                  onClick={() => {
                    setStatusFilter('all')
                    setRoleFilter('all')
                  }}
                >
                  Limpiar filtros
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-2">
              {sortedListItems.map((ev) => (
                <div
                  key={ev.externalId}
                  className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={ev.status} />
                        <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {roleLabel(ev.role)}
                        </span>
                      </div>
                      {ev.openVotingExternalId ? (
                        <span className="animate-pulse text-xs font-semibold text-primary">
                          🗳️ Votación abierta
                        </span>
                      ) : null}
                    </div>

                    <h3 className="text-base font-bold text-brand-navy">
                      <Link
                        to={`/activities/${ev.externalId}`}
                        className="hover:underline hover:text-primary"
                      >
                        {ev.title}
                      </Link>
                    </h3>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p>🗓️ {formatDateTime(ev.scheduledAt)}</p>
                      <p>📍 {ev.locationName}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end border-t border-border/50 pt-3">
                    <Link
                      to={`/activities/${ev.externalId}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Ver detalle →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
