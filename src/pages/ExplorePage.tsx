import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getApiErrorMessage, searchActivities } from '@/lib/api'
import { formatDateTime } from '@/lib/datetime'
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

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>Filtrá por tipo, lugar o fecha.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={handleSearch}>
            <select
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Tipo"
            >
              <option value="">Todos los tipos</option>
              <option value="AIRE_LIBRE">Al aire libre</option>
              <option value="TECHADA">Techada</option>
              <option value="MIXTA">Mixta</option>
            </select>
            <Input
              placeholder="Ubicación"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Ubicación"
            />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Fecha"
            />
            <Button type="submit" disabled={loading}>
              Buscar
            </Button>
          </form>
        </CardContent>
      </Card>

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
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.externalId}>
              <Link
                to={`/activities/${item.externalId}`}
                className="block rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-muted-foreground">
                    {item.participantsCount}/{item.maxParticipants}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-brand-navy">{item.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {formatDateTime(item.scheduledAt)} · {item.locationName}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
