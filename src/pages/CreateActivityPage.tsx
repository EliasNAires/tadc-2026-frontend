import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createActivity, getApiErrorMessage } from '@/lib/api'
import { localDateTimeToIso } from '@/lib/datetime'

const DEFAULT_LAT = -34.6037
const DEFAULT_LNG = -58.3816

/**
 * Geocoding interino (FED-022): mientras F-010 no integre un mapa real (Leaflet, ya
 * diseñado en FED-015), derivamos coordenadas de forma determinística a partir del
 * nombre del lugar para que actividades en lugares distintos no queden todas ancladas
 * al mismo punto. No reemplaza el mapa real, que sigue siendo el objetivo de F-010.
 */
function deterministicGeocode(locationName: string): { lat: number; lng: number } {
  let hash = 0
  for (let i = 0; i < locationName.length; i++) {
    hash = (hash * 31 + locationName.charCodeAt(i)) | 0
  }
  const latOffset = ((Math.abs(hash) % 1000) / 1000 - 0.5) * 0.8
  const lngOffset = ((Math.abs(hash >> 8) % 1000) / 1000 - 0.5) * 0.8
  return { lat: DEFAULT_LAT + latOffset, lng: DEFAULT_LNG + lngOffset }
}

export function CreateActivityPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [activityType, setActivityType] = useState('AIRE_LIBRE')
  const [scheduledAtLocal, setScheduledAtLocal] = useState('')
  const [minParticipants, setMinParticipants] = useState(2)
  const [maxParticipants, setMaxParticipants] = useState(12)
  const [locationName, setLocationName] = useState('')
  // lat/lng ocultos al usuario; se fijan desde el placeholder de mapa
  const [latitude, setLatitude] = useState(DEFAULT_LAT)
  const [longitude, setLongitude] = useState(DEFAULT_LNG)
  const [coordsReady, setCoordsReady] = useState(false)

  const [maxRainProbability, setMaxRainProbability] = useState(40)
  const [maxWindSpeed, setMaxWindSpeed] = useState(30)
  const [minTemperature, setMinTemperature] = useState(10)
  const [maxTemperature, setMaxTemperature] = useState(32)
  const [warningAnticipation, setWarningAnticipation] = useState('PT24H')

  const [joinClosesHoursBefore, setJoinClosesHoursBefore] = useState(12)
  const [leaveClosesHoursBefore, setLeaveClosesHoursBefore] = useState(6)
  const [votingClosesHoursBefore, setVotingClosesHoursBefore] = useState(6)
  const [requiredQuorum, setRequiredQuorum] = useState(2)

  const [maxDaysAfter, setMaxDaysAfter] = useState(7)
  const [allowedFrom, setAllowedFrom] = useState('08:00')
  const [allowedTo, setAllowedTo] = useState('20:00')

  function pinMapPlaceholder() {
    // Placeholder de mapa (FED-022): coords derivadas del nombre del lugar, sin mostrar lat/lng
    const trimmed = locationName.trim()
    if (!trimmed) {
      setError('Escribí el nombre del lugar antes de fijar el punto en el mapa.')
      return
    }
    const { lat, lng } = deterministicGeocode(trimmed)
    setLatitude(lat)
    setLongitude(lng)
    setCoordsReady(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!coordsReady) {
      setError('Elegí un punto en el mapa (placeholder) antes de publicar.')
      return
    }
    // Validación cliente (ADR-035): mismo rango que valida el backend, solo para dar
    // feedback inmediato sin esperar el 400 — el backend sigue siendo quien lo garantiza.
    if (requiredQuorum < minParticipants || requiredQuorum > maxParticipants) {
      setError(
        `El quórum requerido debe estar entre ${minParticipants} y ${maxParticipants}.`,
      )
      return
    }
    setSubmitting(true)
    try {
      const created = await createActivity({
        title: title.trim(),
        description: description.trim(),
        activityType: activityType.trim(),
        locationName: locationName.trim(),
        latitude,
        longitude,
        scheduledAt: localDateTimeToIso(scheduledAtLocal),
        minParticipants,
        maxParticipants,
        warningAnticipation,
        joinClosesHoursBefore,
        leaveClosesHoursBefore,
        votingClosesHoursBefore,
        requiredQuorum,
        maxRainProbability,
        minTemperature,
        maxTemperature,
        maxWindSpeed,
        maxDaysAfter,
        allowedFrom,
        allowedTo,
      })
      navigate(`/activities/${created.externalId}`, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo crear la actividad'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Crear actividad</h1>
        <p className="text-muted-foreground">Completá cada grupo y publicá cuando esté listo.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>1. Datos generales</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="title" className="text-sm font-medium">
                Título
              </label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="description" className="text-sm font-medium">
                Descripción
              </label>
              <textarea
                id="description"
                className="min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="activityType" className="text-sm font-medium">
                Tipo
              </label>
              <select
                id="activityType"
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                required
              >
                <option value="AIRE_LIBRE">Al aire libre</option>
                <option value="TECHADA">Techada</option>
                <option value="MIXTA">Mixta</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="scheduledAt" className="text-sm font-medium">
                Fecha y horario
              </label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={scheduledAtLocal}
                onChange={(e) => setScheduledAtLocal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="minParticipants" className="text-sm font-medium">
                Mín. participantes
              </label>
              <Input
                id="minParticipants"
                type="number"
                min={1}
                value={minParticipants}
                onChange={(e) => setMinParticipants(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="maxParticipants" className="text-sm font-medium">
                Máx. participantes
              </label>
              <Input
                id="maxParticipants"
                type="number"
                min={1}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                required
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Ubicación</CardTitle>
            <CardDescription>
              Indicá el lugar y fijá el punto en el mapa. Latitud/longitud no se muestran.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="locationName" className="text-sm font-medium">
                Nombre del lugar
              </label>
              <Input
                id="locationName"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Parque Centenario, Buenos Aires"
                required
              />
            </div>
            <div
              className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center"
              role="application"
              aria-label="Mapa de ubicación (placeholder)"
            >
              <p className="text-sm text-muted-foreground">
                Escribí el nombre del lugar arriba y fijá el punto — el mapa interactivo
                llega en una próxima versión.
              </p>
              <Button type="button" variant="outline" onClick={pinMapPlaceholder}>
                Fijar punto en el mapa
              </Button>
              {coordsReady ? (
                <p className="text-xs font-medium text-emerald-700">Punto fijado</p>
              ) : (
                <p className="text-xs text-muted-foreground">Sin punto</p>
              )}
            </div>
            {/* lat/lng ocultos — no visibles al usuario */}
            <input type="hidden" name="latitude" value={latitude} readOnly />
            <input type="hidden" name="longitude" value={longitude} readOnly />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Condiciones de clima</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="maxRainProbability" className="text-sm font-medium">
                Prob. lluvia máx. (%)
              </label>
              <Input
                id="maxRainProbability"
                type="number"
                min={0}
                max={100}
                value={maxRainProbability}
                onChange={(e) => setMaxRainProbability(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="maxWindSpeed" className="text-sm font-medium">
                Viento máx. (km/h)
              </label>
              <Input
                id="maxWindSpeed"
                type="number"
                value={maxWindSpeed}
                onChange={(e) => setMaxWindSpeed(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="minTemperature" className="text-sm font-medium">
                Temp. mín. (°C)
              </label>
              <Input
                id="minTemperature"
                type="number"
                value={minTemperature}
                onChange={(e) => setMinTemperature(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="maxTemperature" className="text-sm font-medium">
                Temp. máx. (°C)
              </label>
              <Input
                id="maxTemperature"
                type="number"
                value={maxTemperature}
                onChange={(e) => setMaxTemperature(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="warningAnticipation" className="text-sm font-medium">
                Avisarme con anticipación de
              </label>
              <select
                id="warningAnticipation"
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                value={warningAnticipation}
                onChange={(e) => setWarningAnticipation(e.target.value)}
              >
                <option value="PT12H">12 horas antes</option>
                <option value="PT24H">24 horas antes</option>
                <option value="PT48H">48 horas antes</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Plazos y votación</CardTitle>
            <CardDescription>
              Definí cuándo se cierran la inscripción, la baja y la votación, y cuántos
              votos hacen falta para resolverla.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="joinClosesHoursBefore" className="text-sm font-medium">
                Cierre de inscripción (hs antes)
              </label>
              <Input
                id="joinClosesHoursBefore"
                type="number"
                min={1}
                value={joinClosesHoursBefore}
                onChange={(e) => setJoinClosesHoursBefore(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="leaveClosesHoursBefore" className="text-sm font-medium">
                Cierre de baja (hs antes)
              </label>
              <Input
                id="leaveClosesHoursBefore"
                type="number"
                min={1}
                value={leaveClosesHoursBefore}
                onChange={(e) => setLeaveClosesHoursBefore(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="votingClosesHoursBefore" className="text-sm font-medium">
                Cierre de votación (hs antes)
              </label>
              <Input
                id="votingClosesHoursBefore"
                type="number"
                min={1}
                value={votingClosesHoursBefore}
                onChange={(e) => setVotingClosesHoursBefore(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="requiredQuorum" className="text-sm font-medium">
                Quórum requerido
              </label>
              <Input
                id="requiredQuorum"
                type="number"
                min={minParticipants}
                max={maxParticipants}
                value={requiredQuorum}
                onChange={(e) => setRequiredQuorum(Number(e.target.value))}
                required
              />
              <p className="text-xs text-muted-foreground">
                Cantidad mínima de votos para que la votación sea válida. Entre{' '}
                {minParticipants} y {maxParticipants} (mín. y máx. de participantes).
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5. Reprogramación</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="maxDaysAfter" className="text-sm font-medium">
                Días máx. adelante
              </label>
              <Input
                id="maxDaysAfter"
                type="number"
                min={1}
                value={maxDaysAfter}
                onChange={(e) => setMaxDaysAfter(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="allowedFrom" className="text-sm font-medium">
                Horario desde
              </label>
              <Input
                id="allowedFrom"
                type="time"
                value={allowedFrom}
                onChange={(e) => setAllowedFrom(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="allowedTo" className="text-sm font-medium">
                Horario hasta
              </label>
              <Input
                id="allowedTo"
                type="time"
                value={allowedTo}
                onChange={(e) => setAllowedTo(e.target.value)}
                required
              />
            </div>
          </CardContent>
        </Card>

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Publicando…' : 'Publicar actividad'}
          </Button>
          <Link to="/me/activities" className="inline-flex h-10 items-center text-sm text-primary">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
