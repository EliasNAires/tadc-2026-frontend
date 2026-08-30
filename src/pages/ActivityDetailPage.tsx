import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  addReschedulingOption,
  cancelActivity,
  getActivity,
  getActivityWeather,
  getApiErrorCode,
  getApiErrorMessage,
  getOpenVoting,
  joinActivity,
  leaveActivity,
} from '@/lib/api'
import {
  addDays,
  formatDate,
  formatDateTime,
  formatTimeOnly,
  localDateTimeToIso,
  parseIsoDurationHours,
  subtractHours,
} from '@/lib/datetime'
import type { ActivityDetail, OpenVoting, WeatherForecast } from '@/lib/types'

const WEATHER_EVALUATION_LABEL: Record<string, string> = {
  ACCEPTABLE: 'Acorde',
  UNFAVORABLE: 'No acorde',
  UNAVAILABLE: 'Sin datos disponibles',
}

const ACTIVITY_TYPE_LABEL: Record<string, string> = {
  AIRE_LIBRE: 'Aire libre',
  TECHADA: 'Techada',
  MIXTA: 'Mixta',
}

export function ActivityDetailPage() {
  const { externalId = '' } = useParams<{ externalId: string }>()
  const { user, isAuthenticated } = useAuth()

  const [activity, setActivity] = useState<ActivityDetail | null>(null)
  const [weather, setWeather] = useState<WeatherForecast | null>(null)
  const [weatherError, setWeatherError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [isParticipant, setIsParticipant] = useState(false)
  const [copied, setCopied] = useState(false)
  const [openVoting, setOpenVoting] = useState<OpenVoting | null>(null)
  const [manualOptionDate, setManualOptionDate] = useState('')
  const [manualOptionBusy, setManualOptionBusy] = useState(false)
  const [manualOptionError, setManualOptionError] = useState<string | null>(null)

  const isOrganizer = Boolean(
    user?.externalId &&
    activity?.organizerExternalId &&
    activity.organizerExternalId.toLowerCase() === user.externalId.toLowerCase()
  );

  async function load() {
    if (!externalId) return
    setLoading(true)
    setError(null)
    try {
      const detail = await getActivity(externalId)
      setActivity(detail)
      setIsParticipant(Boolean(detail.currentUserParticipant))
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo cargar la actividad'))
      setActivity(null)
    } finally {
      setLoading(false)
    }

    // TODO(Pendiente UI): badges de veredicto climático y estado UNAVAILABLE (F-008)
    try {
      const forecast = await getActivityWeather(externalId)
      setWeather(forecast)
      setWeatherError(null)
    } catch (err) {
      setWeather(null)
      setWeatherError(getApiErrorMessage(err, 'Pronóstico no disponible'))
    }

    await loadOpenVoting()
  }

  async function loadOpenVoting() {
    try {
      setOpenVoting(await getOpenVoting(externalId))
    } catch {
      setOpenVoting(null)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalId, user?.externalId])

  async function handleJoin() {
    setActionError(null)
    setBusy(true)
    try {
      await joinActivity(externalId)
      setIsParticipant(true)
      await load()
    } catch (err) {
      if (getApiErrorCode(err) === 'ALREADY_PARTICIPATING') {
        setIsParticipant(true)
      } else {
        setActionError(getApiErrorMessage(err, 'No se pudo sumar'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleLeave() {
    setActionError(null)
    setBusy(true)
    try {
      await leaveActivity(externalId)
      setIsParticipant(false)
      await load()
    } catch (err) {
      if (getApiErrorCode(err) === 'PARTICIPATION_NOT_FOUND') {
        setIsParticipant(false)
      } else {
        setActionError(getApiErrorMessage(err, 'No se pudo bajar'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    if (!window.confirm('¿Cancelar esta actividad?')) return
    setActionError(null)
    setBusy(true)
    try {
      await cancelActivity(externalId)
      await load()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'No se pudo cancelar'))
    } finally {
      setBusy(false)
    }
  }

  async function handleAddManualOption(e: React.FormEvent) {
    e.preventDefault()
    setManualOptionError(null)
    if (!manualOptionDate) return
    setManualOptionBusy(true)
    try {
      await addReschedulingOption(externalId, localDateTimeToIso(manualOptionDate))
      setManualOptionDate('')
      await loadOpenVoting()
    } catch (err) {
      setManualOptionError(getApiErrorMessage(err, 'No se pudo agregar la alternativa'))
    } finally {
      setManualOptionBusy(false)
    }
  }

  async function copyInvite() {
    const url = `${window.location.origin}/activities/${externalId}/join`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setActionError('No se pudo copiar el link')
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Cargando detalle…</p>
  }

  if (error || !activity) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive" role="alert">
          {error ?? 'Actividad no encontrada'}
        </p>
        <Link to="/" className="text-sm text-primary">
          Volver a explorar
        </Link>
      </div>
    )
  }

  const canJoinLeave =
    isAuthenticated && !isOrganizer && activity.status !== 'CANCELADA' && activity.status !== 'FINALIZADA'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activity.status} />
            <span className="text-sm text-muted-foreground">
              {activity.participantsCount}/{activity.maxParticipants} participantes
            </span>
          </div>
          <h1 className="text-2xl font-bold text-brand-navy">{activity.title}</h1>
          <p className="text-muted-foreground">
            {formatDateTime(activity.scheduledAt)} · {activity.locationName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => void copyInvite()}>
            {copied ? 'Link copiado' : 'Copiar invitación'}
          </Button>
          {isOrganizer && activity.status !== 'CANCELADA' ? (
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void handleCancel()}
            >
              Cancelar actividad
            </Button>
          ) : null}
        </div>
      </div>

      {activity.description ? (
        <p className="text-sm text-foreground">{activity.description}</p>
      ) : null}

      {/* Banner votación — F-013 UI completa pendiente */}
      <Card>
        <CardHeader>
          <CardTitle>Detalle</CardTitle>
          <CardDescription>
            Tipo: {ACTIVITY_TYPE_LABEL[activity.activityType] ?? activity.activityType} · Organiza{' '}
            {activity.organizerUsername}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <p>
            Podés sumarte hasta el{' '}
            {formatDateTime(subtractHours(activity.scheduledAt, activity.joinClosesHoursBefore))}.
          </p>
          <p>
            Podés bajarte hasta el{' '}
            {formatDateTime(subtractHours(activity.scheduledAt, activity.leaveClosesHoursBefore))}.
          </p>
          <p>
            Si hay votación, podés votar hasta el{' '}
            {formatDateTime(subtractHours(activity.scheduledAt, activity.votingClosesHoursBefore))} ·
            Quórum {activity.requiredQuorum}
          </p>
          <p>
            Clima: lluvia ≤{activity.maxRainProbability}% · {activity.minTemperature}–
            {activity.maxTemperature}°C · viento ≤{activity.maxWindSpeed}
          </p>
          <p>
            {(() => {
              // TODO(FED-021, pendiente F-012): mientras no exista el monitor de clima,
              // no podemos anticipar el día/horario concreto del aviso — solo la ventana.
              const hours = parseIsoDurationHours(activity.warningAnticipation)
              return hours
                ? `Te avisamos si el clima empeora, con ${hours} horas de anticipación.`
                : 'Te avisamos si el clima empeora.'
            })()}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pronóstico</CardTitle>
        </CardHeader>
        <CardContent>
          {weatherError ? (
            <p className="text-sm text-muted-foreground">{weatherError}</p>
          ) : weather ? (
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Evaluación</dt>
                <dd className="font-medium">
                  {WEATHER_EVALUATION_LABEL[weather.evaluation] ?? weather.evaluation}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Para</dt>
                <dd className="font-medium">{formatDateTime(weather.forecastFor)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Lluvia</dt>
                <dd className="font-medium">{weather.rainProbability}%</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Temperatura</dt>
                <dd className="font-medium">{weather.temperature}°C</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Viento</dt>
                <dd className="font-medium">{weather.windSpeed}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Sin datos</p>
          )}
        </CardContent>
      </Card>

      {openVoting ? (
        <Card>
          <CardHeader>
            <CardTitle>Votación abierta</CardTitle>
            <CardDescription>El clima no cumple las condiciones — hay alternativas para votar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">
              Podés votar hasta el {formatDateTime(openVoting.closesAt)}.
            </p>
            {/* TODO(F-013): pantalla de votación real todavía no implementada en React — el link no lleva a nada funcional. */}
            <div className="flex flex-col gap-1">
              <Button type="button" variant="outline" disabled>
                Ver alternativas y votar
              </Button>
              <p className="text-xs text-muted-foreground">Disponible próximamente.</p>
            </div>

            {isOrganizer ? (
              <form
                className="space-y-2 border-t border-border pt-4"
                onSubmit={(e) => void handleAddManualOption(e)}
              >
                <p className="text-sm font-medium">¿Organizás vos esta actividad?</p>
                <p className="text-xs text-muted-foreground">
                  Podés proponer una fecha entre el {formatDate(activity.scheduledAt)} y el{' '}
                  {formatDate(addDays(activity.scheduledAt, activity.maxDaysAfter))}, entre las{' '}
                  {formatTimeOnly(activity.allowedFrom)} y las {formatTimeOnly(activity.allowedTo)}.
                </p>
                <div className="flex flex-wrap items-end gap-2">
                  <input
                    type="datetime-local"
                    aria-label="Fecha y horario de la alternativa"
                    className="flex h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    value={manualOptionDate}
                    onChange={(e) => setManualOptionDate(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="outline" disabled={manualOptionBusy}>
                    Agregar alternativa
                  </Button>
                </div>
                {manualOptionError ? (
                  <p className="text-sm text-destructive" role="alert">
                    {manualOptionError}
                  </p>
                ) : null}
              </form>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {canJoinLeave ? (
        <div className="flex flex-wrap gap-2">
          {!isParticipant ? (
            <Button type="button" disabled={busy} onClick={() => void handleJoin()}>
              Sumarme
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleLeave()}
            >
              Bajarme
            </Button>
          )}
        </div>
      ) : null}

      {!isAuthenticated ? (
        <p className="text-sm text-muted-foreground">
          <Link
            to={`/login?redirect=${encodeURIComponent(`/activities/${externalId}`)}`}
            className="text-primary"
          >
            Iniciá sesión
          </Link>{' '}
          para sumarte o bajarte.
        </p>
      ) : null}

      {actionError ? (
        <p className="text-sm text-destructive" role="alert">
          {actionError}
        </p>
      ) : null}
    </div>
  )
}
