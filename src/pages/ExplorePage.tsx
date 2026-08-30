import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ActivityCard } from '@/components/ActivityCard'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage, searchActivities } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { ActivitySummary } from '@/lib/types'

export function ExplorePage() {
  const [type, setType] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('')
  const [items, setItems] = useState<ActivitySummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  async function load(filters?: { type?: string; location?: string; date?: string }) {
    setLoading(true)
    setError(null)
    try {
      // TODO(Pendiente UI): estados loading / error / empty pulidos según wireframe
      // TODO(Pendiente UI): UI de paginación (API ya soporta page/size)
      const page = await searchActivities({
        type: filters?.type ?? type,
        location: filters?.location ?? location,
        date: filters?.date ?? date,
        page: 0,
        size: 20,
      })
      setItems(page.items)
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudieron cargar las actividades'))
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- carga inicial
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    void load({ type, location, date })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Explorar</h1>
          <p className="text-muted-foreground">Buscá actividades por tipo, lugar o fecha.</p>
        </div>
        <Link
          to="/activities/new"
          className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Crear actividad
        </Link>
      </div>

      {/* Minimalist Control Bar matching Mis Actividades */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <form className="flex flex-wrap items-center gap-4 w-full" onSubmit={handleSearch}>
          {/* Activity Type Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-500">Tipo:</span>
            {[
              ['', 'Todos'],
              ['AIRE_LIBRE', 'Aire libre'],
              ['TECHADA', 'Techada'],
              ['MIXTA', 'Mixta'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={cn(
                  'rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  type === val
                    ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-2xs'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted'
                )}
                onClick={() => {
                  setType(val)
                  void load({ type: val, location, date })
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="hidden h-5 w-px bg-border sm:block" />

          {/* Location Input */}
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="explore-location" className="font-semibold text-slate-500">
              Ubicación:
            </label>
            <input
              id="explore-location"
              type="text"
              placeholder="Buscar por lugar…"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Date Input */}
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="explore-date" className="font-semibold text-slate-500">
              Fecha:
            </label>
            <input
              id="explore-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:ml-auto">
            {type || location || date ? (
              <button
                type="button"
                className="text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline px-1 cursor-pointer"
                onClick={() => {
                  setType('')
                  setLocation('')
                  setDate('')
                  void load({ type: '', location: '', date: '' })
                }}
              >
                Limpiar
              </button>
            ) : null}
            <Button type="submit" size="sm" disabled={loading} className="h-8 text-xs font-semibold px-4">
              Buscar
            </Button>
          </div>
        </form>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay actividades para esos filtros.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-2">
          {items.map((item) => (
            <ActivityCard
              key={item.externalId}
              externalId={item.externalId}
              title={item.title}
              scheduledAt={item.scheduledAt}
              locationName={item.locationName}
              status={item.status}
              activityType={item.activityType}
              organizerUsername={item.organizerUsername}
              participantsCount={item.participantsCount}
              maxParticipants={item.maxParticipants}
            />
          ))}
        </div>
      )}
    </div>
  )
}
