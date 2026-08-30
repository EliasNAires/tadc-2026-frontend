import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { StatusBadge } from '@/components/StatusBadge'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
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
  formatRelativeTime,
  formatTimeOnly,
  localDateTimeToIso,
  parseIsoDurationHours,
  subtractHours,
} from '@/lib/datetime'
import type { ActivityDetail, OpenVoting, WeatherForecast } from '@/lib/types'
import {
  AlertTriangle,
  Bell,
  Building,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  CloudRain,
  Compass,
  Droplets,
  MapPin,
  Share2,
  Sparkles,
  Sun,
  Thermometer,
  Trash2,
  Trees,
  User,
  UserMinus,
  UserPlus,
  Users,
  Vote,
  Wind,
} from 'lucide-react'

const WEATHER_EVALUATION_LABEL: Record<string, string> = {
  ACCEPTABLE: 'Acorde · Condiciones óptimas',
  UNFAVORABLE: 'No acorde · Clima desfavorable',
  UNAVAILABLE: 'Sin datos disponibles',
}

const ACTIVITY_TYPE_LABEL: Record<string, string> = {
  AIRE_LIBRE: 'Aire libre',
  TECHADA: 'Techada',
  MIXTA: 'Mixta',
}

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

function getWeatherIcon(evaluation: string, rainProb: number) {
  if (evaluation === 'UNAVAILABLE') return <CloudOff className="h-6 w-6 text-slate-500" />
  if (rainProb > 40) return <CloudRain className="h-6 w-6 text-sky-600" />
  if (evaluation === 'UNFAVORABLE') return <AlertTriangle className="h-6 w-6 text-amber-600" />
  return <Sun className="h-6 w-6 text-amber-500" />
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
  )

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
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="animate-pulse text-sm font-medium text-slate-600">Cargando detalle de la actividad…</p>
      </div>
    )
  }

  if (error || !activity) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center shadow-xs">
        <AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
        <p className="text-sm font-medium text-destructive" role="alert">
          {error ?? 'Actividad no encontrada'}
        </p>
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Volver a explorar
        </Link>
      </div>
    )
  }

  const canJoinLeave =
    isAuthenticated && !isOrganizer && activity.status !== 'CANCELADA' && activity.status !== 'FINALIZADA'

  const occupancyPercentage = Math.min(
    100,
    Math.round((activity.participantsCount / activity.maxParticipants) * 100)
  )
  const isQuorumMet = activity.participantsCount >= activity.requiredQuorum

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Header Card */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4 lg:max-w-2xl">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={activity.status} />
              <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                {getActivityTypeIcon(activity.activityType)}
                <span>{ACTIVITY_TYPE_LABEL[activity.activityType] ?? activity.activityType}</span>
              </div>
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

          {/* Action Bar / Controls */}
          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl border-slate-300 bg-white font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
              onClick={() => void copyInvite()}
            >
              {copied ? (
                <>
                  <Check className="mr-2 h-4 w-4 text-emerald-600" />
                  Link copiado
                </>
              ) : (
                <>
                  <Share2 className="mr-2 h-4 w-4 text-slate-600" />
                  Compartir invitación
                </>
              )}
            </Button>

            {canJoinLeave ? (
              !isParticipant ? (
                <Button
                  type="button"
                  disabled={busy}
                  className="h-10 rounded-xl bg-primary px-6 font-semibold shadow-xs hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                  onClick={() => void handleJoin()}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Sumarme a la actividad
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="h-10 rounded-xl border-rose-300 bg-rose-50 font-semibold text-rose-800 hover:bg-rose-100 hover:border-rose-400 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                  onClick={() => void handleLeave()}
                >
                  <UserMinus className="mr-2 h-4 w-4" />
                  Bajarme de la actividad
                </Button>
              )
            ) : null}

            {isOrganizer && activity.status !== 'CANCELADA' ? (
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                className="h-10 rounded-xl font-semibold shadow-xs hover:bg-destructive/90 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                onClick={() => void handleCancel()}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Cancelar actividad
              </Button>
            ) : null}

            {!isAuthenticated ? (
              <p className="text-xs font-medium text-slate-600">
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/activities/${externalId}`)}`}
                  className="font-bold text-primary hover:underline"
                >
                  Iniciá sesión
                </Link>{' '}
                para sumarte.
              </p>
            ) : null}

            {actionError ? (
              <p className="text-xs font-semibold text-destructive" role="alert">
                {actionError}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Main Grid: Left Details & Deadlines, Right Weather & Open Voting */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Participants Capacity Card */}
          <Card className="rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Participantes y Capacidad
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-slate-500">
                      Estado de convocatoria y quórum
                    </CardDescription>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-slate-900">
                  {activity.participantsCount} / {activity.maxParticipants}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Occupancy Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full transition-all duration-500 ${
                      occupancyPercentage >= 100
                        ? 'bg-emerald-600'
                        : isQuorumMet
                        ? 'bg-primary'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${occupancyPercentage}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>Mínimo: {activity.minParticipants}</span>
                  <span>Ocupación: {occupancyPercentage}%</span>
                  <span>Máximo: {activity.maxParticipants}</span>
                </div>
              </div>

              {/* Quorum status indicator pill */}
              <div
                className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
                  isQuorumMet
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-amber-300 bg-amber-50 text-amber-950'
                }`}
              >
                {isQuorumMet ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                )}
                <div>
                  <span className="font-bold">
                    {isQuorumMet ? 'Quórum alcanzado' : 'Quórum pendiente'}
                  </span>
                  <span className="ml-1 text-slate-800">
                    ({activity.participantsCount} de {activity.requiredQuorum} necesarios para confirmar el evento)
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Deadlines Grid */}
          <Card className="rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">
                    Reglas y Plazos Límites
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-slate-500">
                    Fechas clave para participantes y votaciones
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* Join deadline */}
                <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2 text-emerald-600">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Plazo para Sumarte
                    </p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {formatDateTime(subtractHours(activity.scheduledAt, activity.joinClosesHoursBefore))}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {formatRelativeTime(subtractHours(activity.scheduledAt, activity.joinClosesHoursBefore))}
                    </p>
                  </div>
                </div>

                {/* Leave deadline */}
                <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mt-0.5 rounded-lg bg-amber-500/10 p-2 text-amber-600">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Plazo para Bajarte
                    </p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {formatDateTime(subtractHours(activity.scheduledAt, activity.leaveClosesHoursBefore))}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {formatRelativeTime(subtractHours(activity.scheduledAt, activity.leaveClosesHoursBefore))}
                    </p>
                  </div>
                </div>

                {/* Voting deadline */}
                <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mt-0.5 rounded-lg bg-sky-500/10 p-2 text-sky-600">
                    <Vote className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Cierre de Votación
                    </p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {formatDateTime(subtractHours(activity.scheduledAt, activity.votingClosesHoursBefore))}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      {formatRelativeTime(subtractHours(activity.scheduledAt, activity.votingClosesHoursBefore))}
                    </p>
                  </div>
                </div>

                {/* Quorum requirement */}
                <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mt-0.5 rounded-lg bg-indigo-500/10 p-2 text-indigo-600">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Quórum de Reagendamiento
                    </p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {activity.requiredQuorum} participantes
                    </p>
                    <p className="text-[11px] text-slate-600">Mínimo para aprobar alternativas</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column (5 cols): Weather & Open Voting */}
        <div className="space-y-6 lg:col-span-5">
          {/* Weather Forecast Highlight Card */}
          <Card className="overflow-hidden rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="border-b border-sky-100 bg-sky-50/70 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
                    <Cloud className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      Pronóstico del Clima
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-slate-500">
                      Monitoreo automático PlanCast
                    </CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {weatherError ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-center text-xs font-semibold text-amber-900">
                  <AlertTriangle className="mx-auto mb-1 h-5 w-5 text-amber-600" />
                  <p>{weatherError}</p>
                </div>
              ) : weather ? (
                <>
                  {/* Overall Evaluation Badge */}
                  <div
                    className={`flex items-center justify-between rounded-xl border p-3.5 ${
                      weather.evaluation === 'ACCEPTABLE'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        : weather.evaluation === 'UNFAVORABLE'
                        ? 'border-amber-300 bg-amber-50 text-amber-950'
                        : 'border-slate-300 bg-slate-100 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {getWeatherIcon(weather.evaluation, weather.rainProbability)}
                      <div>
                        <p className="text-xs font-extrabold">
                          {WEATHER_EVALUATION_LABEL[weather.evaluation] ?? weather.evaluation}
                        </p>
                        <p className="text-[11px] font-medium text-slate-700">
                          Pronóstico para {formatDateTime(weather.forecastFor)}
                        </p>
                      </div>
                    </div>
                    <span className="text-2xl font-black text-slate-900">{weather.temperature}°C</span>
                  </div>

                  {/* Metrics Grid / Chips */}
                  <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                    {/* Temperature Chip */}
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-amber-500" />
                        <div>
                          <p className="font-bold text-slate-900">Temperatura</p>
                          <p className="text-[11px] font-medium text-slate-600">
                            Permitido: {activity.minTemperature}° – {activity.maxTemperature}°C
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-slate-900 text-sm">
                        {weather.temperature}°C
                      </span>
                    </div>

                    {/* Rain Probability Chip */}
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-sky-500" />
                        <div>
                          <p className="font-bold text-slate-900">Lluvia</p>
                          <p className="text-[11px] font-medium text-slate-600">
                            Máx permitido: {activity.maxRainProbability}%
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-slate-900 text-sm">
                        {weather.rainProbability}%
                      </span>
                    </div>

                    {/* Wind Speed Chip */}
                    <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Wind className="h-4 w-4 text-indigo-500" />
                        <div>
                          <p className="font-bold text-slate-900">Viento</p>
                          <p className="text-[11px] font-medium text-slate-600">
                            Máx permitido: {activity.maxWindSpeed} km/h
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-slate-900 text-sm">
                        {weather.windSpeed} km/h
                      </span>
                    </div>
                  </div>

                  {/* Weather Alert Window Callout */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs font-medium text-sky-950">
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                    <div>
                      {(() => {
                        const hours = parseIsoDurationHours(activity.warningAnticipation)
                        return hours ? (
                          <span>
                            Te notificaremos con <strong className="font-bold text-sky-950">{hours} horas</strong> de
                            anticipación si las condiciones empeoran.
                          </span>
                        ) : (
                          <span>Te notificaremos automáticamente si el clima empeora.</span>
                        )
                      })()}
                    </div>
                  </div>
                </>
              ) : (
                <p className="py-4 text-center text-xs font-medium text-slate-500">Sin datos del clima</p>
              )}
            </CardContent>
          </Card>

          {/* Open Voting Section (If active) */}
          {openVoting ? (
            <Card className="rounded-2xl border-amber-300 bg-amber-50/70 shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                    <Vote className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-amber-950">
                      Votación Abierta
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-amber-900">
                      El clima actual no es favorable — votá alternativas
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs font-semibold text-amber-950">
                  Podés emitir tu voto hasta el{' '}
                  <strong className="font-extrabold">{formatDateTime(openVoting.closesAt)}</strong>.
                </p>

                <div>
                  <Link
                    to={`/votings/${openVoting.externalId}`}
                    className={cn(
                      buttonVariants({ variant: 'default' }),
                      'w-full text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs',
                    )}
                  >
                    Ver alternativas y votar
                  </Link>
                </div>

                {isOrganizer ? (
                  <form
                    className="space-y-3 border-t border-amber-200 pt-4"
                    onSubmit={(e) => void handleAddManualOption(e)}
                  >
                    <p className="text-xs font-bold text-amber-950">
                      Agregar alternativa (Organizador)
                    </p>
                    <p className="text-[11px] font-medium text-amber-900">
                      Fechas permitidas: {formatDate(activity.scheduledAt)} al{' '}
                      {formatDate(addDays(activity.scheduledAt, activity.maxDaysAfter))} ({formatTimeOnly(activity.allowedFrom)} - {formatTimeOnly(activity.allowedTo)} hs).
                    </p>
                    <div className="flex flex-col gap-2">
                      <input
                        type="datetime-local"
                        aria-label="Fecha y horario de la alternativa"
                        className="flex h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900"
                        value={manualOptionDate}
                        onChange={(e) => setManualOptionDate(e.target.value)}
                        required
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={manualOptionBusy}
                        className="h-9 rounded-xl text-xs font-semibold border-amber-300 bg-white hover:bg-amber-100/80 hover:border-amber-400 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                      >
                        Agregar alternativa
                      </Button>
                    </div>
                    {manualOptionError ? (
                      <p className="text-xs font-semibold text-destructive" role="alert">
                        {manualOptionError}
                      </p>
                    ) : null}
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  )
}
