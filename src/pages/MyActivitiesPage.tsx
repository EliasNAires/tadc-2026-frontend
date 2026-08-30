import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ActivityCard } from '@/components/ActivityCard'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage, getMyActivities } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { MyActivityItem } from '@/lib/types'

type RoleFilter = 'all' | 'organizer' | 'participant'
type StatusFilter =
  | 'active'
  | 'all'
  | 'PROPUESTA'
  | 'CONFIRMADA'
  | 'REPROGRAMADA'
  | 'CANCELADA'
  | 'FINALIZADA'

export function MyActivitiesPage() {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [items, setItems] = useState<MyActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  /** Orden único: de la más próxima a la más lejana (ascendente por `scheduledAt`). */
  const visibleItems = useMemo(() => {
    return items
      .filter((item) => {
        if (statusFilter === 'active') {
          return item.status !== 'CANCELADA' && item.status !== 'FINALIZADA'
        }
        if (statusFilter === 'all') {
          return true
        }
        return item.status === statusFilter
      })
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  }, [items, statusFilter])

  const hasFilters = statusFilter !== 'all' || roleFilter !== 'all'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Mis actividades</h1>
          <p className="text-muted-foreground">
            Tus actividades ordenadas de la más próxima a la más lejana.
          </p>
        </div>
        <Link
          to="/activities/new"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Crear actividad
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500">Rol:</span>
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
                'rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                roleFilter === value
                  ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-2xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted'
              )}
              onClick={() => setRoleFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden h-5 w-px bg-border sm:block" />

        <div className="flex items-center gap-1.5 text-xs">
          <label htmlFor="status-filter" className="font-semibold text-slate-500">
            Estado:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            className="h-8 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"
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

        {hasFilters ? (
          <button
            type="button"
            className="cursor-pointer px-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:ml-auto"
            onClick={() => {
              setRoleFilter('all')
              setStatusFilter('all')
            }}
          >
            Limpiar
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Cargando actividades…</p>
      ) : error ? (
        <p className="py-8 text-center text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center shadow-xs">
          <p className="text-sm text-muted-foreground">
            No se encontraron actividades con los filtros seleccionados.
          </p>
          {hasFilters ? (
            <Button
              type="button"
              variant="link"
              className="mt-2 text-xs"
              onClick={() => {
                setRoleFilter('all')
                setStatusFilter('all')
              }}
            >
              Limpiar filtros
            </Button>
          ) : null}
        </div>
      ) : (
        <section aria-label="Lista de actividades" className="space-y-3">
          {visibleItems.map((item) => (
            <ActivityCard
              key={item.externalId}
              externalId={item.externalId}
              title={item.title}
              scheduledAt={item.scheduledAt}
              locationName={item.locationName}
              status={item.status}
              role={item.role}
              openVotingExternalId={item.openVotingExternalId}
            />
          ))}
        </section>
      )}
    </div>
  )
}
