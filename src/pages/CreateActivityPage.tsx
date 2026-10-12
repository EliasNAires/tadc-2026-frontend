import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LocationMapPicker, type LocationSelection } from '@/components/LocationMapPicker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { createActivity, getApiErrorMessage, updateActivity } from '@/lib/api'
import { formatTimeOnly, localDateTimeToIso } from '@/lib/datetime'
import type { ActivityDetail } from '@/lib/types'

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function defaultScheduledAtLocal(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(18, 0, 0, 0)
  return toDatetimeLocalValue(date)
}

type CreateActivityPageProps = {
  /** Actividad existente: el formulario arranca precargado y guardar hace PUT (F-020). */
  initial?: ActivityDetail
}

export function CreateActivityPage({ initial }: CreateActivityPageProps = {}) {
  const navigate = useNavigate()
  const isEdit = Boolean(initial)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [activityType, setActivityType] = useState(initial?.activityType ?? 'AIRE_LIBRE')
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() =>
    initial ? toDatetimeLocalValue(new Date(initial.scheduledAt)) : defaultScheduledAtLocal(),
  )
  const [minParticipants, setMinParticipants] = useState(initial?.minParticipants ?? 2)
  const [maxParticipants, setMaxParticipants] = useState(initial?.maxParticipants ?? 12)
  const [location, setLocation] = useState<LocationSelection | null>(
    initial
      ? {
          locationName: initial.locationName,
          latitude: initial.latitude,
          longitude: initial.longitude,
        }
      : null,
  )

  const [maxRainProbability, setMaxRainProbability] = useState(initial?.maxRainProbability ?? 40)
  const [maxWindSpeed, setMaxWindSpeed] = useState(initial?.maxWindSpeed ?? 30)
  const [minTemperature, setMinTemperature] = useState(initial?.minTemperature ?? 10)
  const [maxTemperature, setMaxTemperature] = useState(initial?.maxTemperature ?? 32)
  const [warningAnticipation, setWarningAnticipation] = useState(
    initial?.warningAnticipation ?? 'PT24H',
  )

  const [joinClosesHoursBefore, setJoinClosesHoursBefore] = useState(
    initial?.joinClosesHoursBefore ?? 12,
  )
  const [leaveClosesHoursBefore, setLeaveClosesHoursBefore] = useState(
    initial?.leaveClosesHoursBefore ?? 6,
  )
  const [votingClosesHoursBefore, setVotingClosesHoursBefore] = useState(
    initial?.votingClosesHoursBefore ?? 6,
  )
  const [requiredQuorum, setRequiredQuorum] = useState(initial?.requiredQuorum ?? 2)

  const [maxDaysAfter, setMaxDaysAfter] = useState(initial?.maxDaysAfter ?? 7)
  const [allowedFrom, setAllowedFrom] = useState(
    initial ? formatTimeOnly(initial.allowedFrom) : '08:00',
  )
  const [allowedTo, setAllowedTo] = useState(initial ? formatTimeOnly(initial.allowedTo) : '20:00')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!location) {
      setError('Elegí un punto en el mapa antes de publicar.')
      return
    }
    // Validación cliente (ADR-035): mismo rango que valida el backend, solo para dar
    // feedback inmediato sin esperar el 400 — el backend sigue siendo quien lo garantiza.
    if (requiredQuorum < minParticipants || requiredQuorum > maxParticipants) {
      setError(`El quórum requerido debe estar entre ${minParticipants} y ${maxParticipants}.`)
      return
    }
    if (new Date(scheduledAtLocal).getTime() <= Date.now()) {
      setError('La fecha y horario tienen que ser posteriores a ahora.')
      return
    }
    setSubmitting(true)
    try {
      const body = {
        title: title.trim(),
        description: description.trim(),
        activityType: activityType.trim(),
        locationName: location.locationName,
        latitude: location.latitude,
        longitude: location.longitude,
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
      }
      const saved = initial
        ? await updateActivity(initial.externalId, body)
        : await createActivity(body)
      navigate(`/activities/${saved.externalId}`, { replace: true })
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          isEdit ? 'No se pudo guardar la actividad' : 'No se pudo crear la actividad',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          {isEdit ? 'Editar actividad' : 'Crear actividad'}
        </h1>
        <p className="text-muted-foreground">
          {isEdit
            ? 'Modificá los datos y guardá los cambios.'
            : 'Completá cada grupo y publicá cuando esté listo.'}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>1. Datos generales</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Título" htmlFor="title" className="sm:col-span-2">
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </FormField>
            <FormField label="Descripción" htmlFor="description" className="sm:col-span-2">
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>
            <FormField label="Tipo" htmlFor="activityType">
              <Select
                id="activityType"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                required
              >
                <option value="AIRE_LIBRE">Al aire libre</option>
                <option value="TECHADA">Techada</option>
                <option value="MIXTA">Mixta</option>
              </Select>
            </FormField>
            <FormField label="Fecha y horario" htmlFor="scheduledAt">
              <Input
                id="scheduledAt"
                type="datetime-local"
                min={toDatetimeLocalValue(new Date())}
                value={scheduledAtLocal}
                onChange={(e) => setScheduledAtLocal(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Mín. participantes" htmlFor="minParticipants">
              <Input
                id="minParticipants"
                type="number"
                min={1}
                value={minParticipants}
                onChange={(e) => setMinParticipants(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Máx. participantes" htmlFor="maxParticipants">
              <Input
                id="maxParticipants"
                type="number"
                min={1}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Ubicación</CardTitle>
            <CardDescription>
              Elegí el punto en el mapa. El nombre del lugar se obtiene automáticamente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LocationMapPicker value={location} onChange={setLocation} disabled={submitting} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Condiciones de clima</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Prob. lluvia máx. (%)" htmlFor="maxRainProbability">
              <Input
                id="maxRainProbability"
                type="number"
                min={0}
                max={100}
                value={maxRainProbability}
                onChange={(e) => setMaxRainProbability(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Viento máx. (km/h)" htmlFor="maxWindSpeed">
              <Input
                id="maxWindSpeed"
                type="number"
                value={maxWindSpeed}
                onChange={(e) => setMaxWindSpeed(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Temp. mín. (°C)" htmlFor="minTemperature">
              <Input
                id="minTemperature"
                type="number"
                value={minTemperature}
                onChange={(e) => setMinTemperature(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Temp. máx. (°C)" htmlFor="maxTemperature">
              <Input
                id="maxTemperature"
                type="number"
                value={maxTemperature}
                onChange={(e) => setMaxTemperature(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField
              label="Avisarme con anticipación de"
              htmlFor="warningAnticipation"
              className="sm:col-span-2"
            >
              <Select
                id="warningAnticipation"
                value={warningAnticipation}
                onChange={(e) => setWarningAnticipation(e.target.value)}
              >
                <option value="PT12H">12 horas antes</option>
                <option value="PT24H">24 horas antes</option>
                <option value="PT48H">48 horas antes</option>
              </Select>
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Plazos y votación</CardTitle>
            <CardDescription>
              Definí cuándo se cierran la inscripción, la baja y la votación, y cuántos votos hacen
              falta para resolverla.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Cierre de inscripción (hs antes)" htmlFor="joinClosesHoursBefore">
              <Input
                id="joinClosesHoursBefore"
                type="number"
                min={1}
                value={joinClosesHoursBefore}
                onChange={(e) => setJoinClosesHoursBefore(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Cierre de baja (hs antes)" htmlFor="leaveClosesHoursBefore">
              <Input
                id="leaveClosesHoursBefore"
                type="number"
                min={1}
                value={leaveClosesHoursBefore}
                onChange={(e) => setLeaveClosesHoursBefore(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Cierre de votación (hs antes)" htmlFor="votingClosesHoursBefore">
              <Input
                id="votingClosesHoursBefore"
                type="number"
                min={1}
                value={votingClosesHoursBefore}
                onChange={(e) => setVotingClosesHoursBefore(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField
              label="Quórum requerido"
              htmlFor="requiredQuorum"
              hint={`Cantidad mínima de votos para que la votación sea válida. Entre ${minParticipants} y ${maxParticipants} (mín. y máx. de participantes).`}
            >
              <Input
                id="requiredQuorum"
                type="number"
                min={minParticipants}
                max={maxParticipants}
                value={requiredQuorum}
                onChange={(e) => setRequiredQuorum(Number(e.target.value))}
                aria-describedby="requiredQuorum-hint"
                required
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5. Reprogramación</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField label="Días máx. adelante" htmlFor="maxDaysAfter">
              <Input
                id="maxDaysAfter"
                type="number"
                min={1}
                value={maxDaysAfter}
                onChange={(e) => setMaxDaysAfter(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Horario desde" htmlFor="allowedFrom">
              <Input
                id="allowedFrom"
                type="time"
                value={allowedFrom}
                onChange={(e) => setAllowedFrom(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Horario hasta" htmlFor="allowedTo">
              <Input
                id="allowedTo"
                type="time"
                value={allowedTo}
                onChange={(e) => setAllowedTo(e.target.value)}
                required
              />
            </FormField>
          </CardContent>
        </Card>

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={submitting}>
            {isEdit
              ? submitting
                ? 'Guardando…'
                : 'Guardar cambios'
              : submitting
                ? 'Publicando…'
                : 'Publicar actividad'}
          </Button>
          <Link
            to={initial ? `/activities/${initial.externalId}` : '/me/activities'}
            className="inline-flex h-10 items-center text-sm text-primary"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
