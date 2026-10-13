import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { useActivity, useAddReschedulingOption } from '@/hooks/queries/activities'
import { useCastVote, useVotingDetail, useVotingResults } from '@/hooks/queries/votings'
import { getApiErrorMessage } from '@/lib/api'
import { formatDateTime, formatRelativeTime, localDateTimeToIso } from '@/lib/datetime'
import type { VotingOptionDetail } from '@/lib/types'
import { ManualOptionForm } from '@/components/ManualOptionForm'
import { QuorumIndicator } from '@/components/QuorumIndicator'
import { RefreshingIndicator } from '@/components/RefreshingIndicator'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  Vote,
} from 'lucide-react'

export function VotingPage() {
  const { externalId } = useParams<{ externalId: string }>()
  const { user } = useAuth()
  const votingQuery = useVotingDetail(externalId)
  const voting = votingQuery.data ?? null
  const activityQuery = useActivity(voting?.activityExternalId)
  const activity = activityQuery.data ?? null
  const resultsQuery = useVotingResults(externalId, voting?.status === 'RESOLVED')
  const results = resultsQuery.data ?? null
  const castVoteMutation = useCastVote(externalId)
  const addOptionMutation = useAddReschedulingOption(voting?.activityExternalId ?? '')

  // Vacío hasta que el usuario elige: mientras tanto vale su voto actual o la primera opción.
  const [pickedOption, setPickedOption] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const selectedOption =
    pickedOption || voting?.currentUserOptionExternalId || voting?.options[0]?.externalId || ''
  const submitting = castVoteMutation.isPending
  const loading = votingQuery.isPending || (Boolean(voting) && activityQuery.isPending)
  const loadError = (!voting && votingQuery.error) || (!activity && activityQuery.error)
  const refreshing =
    (votingQuery.isFetching && !votingQuery.isPending) ||
    (resultsQuery.isFetching && !resultsQuery.isPending)

  async function handleAddManualOption(dateLocalString: string) {
    try {
      await addOptionMutation.mutateAsync(localDateTimeToIso(dateLocalString))
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'No se pudo agregar la alternativa'))
    }
  }

  async function handleVoteSubmit(e: FormEvent) {
    e.preventDefault()
    if (!externalId || !selectedOption || submitting) return

    setSuccessMsg(null)
    setError(null)
    try {
      const res = await castVoteMutation.mutateAsync(selectedOption)
      const isChange = Boolean(res.updatedAt)
      setSuccessMsg(
        isChange
          ? '¡Tu voto fue actualizado exitosamente!'
          : '¡Tu voto fue registrado exitosamente!',
      )
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo registrar el voto'))
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl py-12 px-4 space-y-4">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <AlertTriangle className="mx-auto h-8 w-8 text-rose-500" />
          <h2 className="text-base font-bold text-rose-950">No se pudo abrir la votación</h2>
          <p className="text-sm text-rose-700 font-medium">
            {getApiErrorMessage(loadError, 'Error al cargar el detalle de la votación')}
          </p>
          <Link to="/me/activities" className={cn(buttonVariants({ variant: 'outline' }), 'mt-2')}>
            Volver a Mis Actividades
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-3 text-sm text-slate-500 font-medium">Cargando votación...</p>
      </div>
    )
  }

  if (!voting || !activity) return null

  const totalVotesCast = voting.options.reduce((sum, opt) => sum + opt.votesCount, 0)
  const isVotingOpen = voting.status === 'OPEN'
  const hasUserVoted = Boolean(voting.currentUserOptionExternalId)
  const isOrganizer = Boolean(
    user?.id &&
    activity.organizerId &&
    activity.organizerId.toLowerCase() === user.id.toLowerCase(),
  )

  const getOptionBadge = (source: string) => {
    switch (source) {
      case 'KEEP':
        return (
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-800">
            Fecha Original
          </span>
        )
      case 'AUTOMATIC':
        return (
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800 border border-blue-200">
            Sugerida Clima
          </span>
        )
      case 'MANUAL':
        return (
          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold text-purple-800 border border-purple-200">
            Propuesta Organizador
          </span>
        )
      default:
        return null
    }
  }

  const getOptionTitle = (opt: VotingOptionDetail) => {
    if (opt.source === 'KEEP') {
      return `Mantener fecha original (${formatDateTime(opt.proposedAt)})`
    }
    return formatDateTime(opt.proposedAt)
  }

  const winnerOptionId = results?.winnerOptionExternalId ?? voting.winnerOptionExternalId
  const winnerOption = winnerOptionId
    ? voting.options.find((o) => o.externalId === winnerOptionId)
    : null

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      {/* Top Header / Breadcrumb */}
      <div>
        <Link
          to={`/activities/${activity.externalId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary transition-colors mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al detalle de la actividad
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">
              Votación: {activity.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-600">
              El clima no es favorable para la fecha estipulada. Elegí una alternativa de
              reprogramación.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase border ${
              isVotingOpen
                ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                : 'bg-slate-200 text-slate-700 border-slate-300'
            }`}
          >
            {isVotingOpen ? 'Votación Abierta' : 'Votación Finalizada'}
          </span>
        </div>
      </div>

      {/* Activity Context Bar */}
      <Card className="rounded-xl bg-slate-50/60 shadow-xs border-slate-200">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Fecha original: {formatDateTime(activity.scheduledAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-rose-500" />
            <span>{activity.locationName}</span>
          </div>
        </CardContent>
      </Card>

      {/* Alerts / Success / Error Messages */}
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Status & Quorum Information */}
      <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
        {/* Deadline Card */}
        <Card className="rounded-xl border-amber-200 bg-amber-50/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-amber-600" />
              Cierre de Votación
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-sm font-extrabold text-amber-900">
              {formatDateTime(voting.closesAt)}
            </p>
            <p className="text-xs font-medium text-amber-700">
              {isVotingOpen
                ? `Cierra ${formatRelativeTime(voting.closesAt)}`
                : 'La votación ya se encuentra cerrada.'}
            </p>
          </CardContent>
        </Card>

        {/* Quorum Indicator */}
        <QuorumIndicator totalVotes={totalVotesCast} requiredQuorum={voting.requiredQuorum} />
      </div>

      {/* Form / Options Section when Voting is OPEN */}
      {isVotingOpen ? (
        <Card className="rounded-2xl border-border shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-brand-navy flex items-center gap-2">
              <Vote className="h-5 w-5 text-primary" />
              <span>Alternativas Disponibles</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Seleccioná tu opción preferida. Podés modificar tu voto antes del cierre.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVoteSubmit} className="space-y-4">
              <div className="space-y-3" role="radiogroup" aria-label="Opciones de votación">
                {voting.options.map((opt) => {
                  const isSelected = selectedOption === opt.externalId
                  const isMyCurrentVote = voting.currentUserOptionExternalId === opt.externalId

                  return (
                    <label
                      key={opt.externalId}
                      className={`relative flex cursor-pointer items-start justify-between rounded-xl border p-4 transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-slate-200 bg-card hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="voting-option"
                          value={opt.externalId}
                          checked={isSelected}
                          onChange={() => setPickedOption(opt.externalId)}
                          className="mt-1 h-4 w-4 text-primary accent-primary"
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {getOptionTitle(opt)}
                            </span>
                            {getOptionBadge(opt.source)}
                            {isMyCurrentVote ? (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                                Tu voto actual
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500">
                            {opt.source === 'KEEP'
                              ? 'Mantener la fecha original planificada.'
                              : opt.source === 'AUTOMATIC'
                                ? 'Fecha alternativa propuesta automáticamente por el monitor climático.'
                                : 'Fecha agregada manualmente por el organizador.'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-extrabold text-slate-700">
                          {opt.votesCount} {opt.votesCount === 1 ? 'voto' : 'votos'}
                        </span>
                      </div>
                    </label>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Button
                  type="submit"
                  disabled={submitting || !selectedOption}
                  className="bg-primary font-bold text-white hover:bg-primary/90"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Registrando voto...
                    </>
                  ) : hasUserVoted ? (
                    'Cambiar voto'
                  ) : (
                    'Confirmar voto'
                  )}
                </Button>

                <Link
                  to={`/activities/${activity.externalId}`}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Volver a la Actividad
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        /* Resolved State Card */
        <Card className="rounded-2xl border-slate-200 bg-slate-50/50 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-brand-navy flex items-center gap-2">
              <Info className="h-5 w-5 text-slate-600" />
              <span>Resultado de la Votación</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {winnerOption ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-1">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Opción Ganadora
                </p>
                <p className="text-base font-extrabold text-emerald-950">
                  {getOptionTitle(winnerOption)}
                </p>
                <p className="text-xs font-medium text-emerald-800">
                  {winnerOption.source === 'KEEP'
                    ? 'Se mantuvo la fecha original de la actividad.'
                    : `La actividad se reprogramó exitosamente.`}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-1">
                <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">
                  Sin Ganador — Actividad Cancelada
                </p>
                <p className="text-sm font-medium text-rose-900">
                  La votación finalizó sin una opción ganadora debido a falta de quórum o un empate
                  entre las opciones más votadas. Por política de seguridad, la actividad fue
                  cancelada.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Manual alternative (organizer, voting OPEN) */}
      {isVotingOpen && isOrganizer ? (
        <Card className="rounded-2xl border-amber-300 bg-amber-50/70 shadow-xs">
          <CardContent className="pt-6">
            <ManualOptionForm
              activity={activity}
              onAdd={handleAddManualOption}
              className="border-t-0 pt-0"
            />
          </CardContent>
        </Card>
      ) : null}

      {/* Partial / Final Breakdown Section */}
      <Card className="rounded-2xl border-border shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold text-slate-800">
              {isVotingOpen ? 'Resultados Parciales' : 'Desglose de Votos Finales'}
            </CardTitle>
            <RefreshingIndicator active={refreshing} />
          </div>
          <CardDescription className="text-xs text-slate-500">
            Total acumulado: {totalVotesCast} votos de participantes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {voting.options.map((opt) => {
            const percentage =
              totalVotesCast > 0 ? Math.round((opt.votesCount / totalVotesCast) * 100) : 0
            const isWinner = voting.winnerOptionExternalId === opt.externalId

            return (
              <div key={opt.externalId} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    {getOptionTitle(opt)}
                    {isWinner ? (
                      <span className="text-[10px] font-extrabold text-emerald-600 uppercase">
                        (Ganador)
                      </span>
                    ) : null}
                  </span>
                  <span>
                    {opt.votesCount} votos ({percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isWinner ? 'bg-emerald-500' : 'bg-primary'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
