import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { addDays, formatDate, formatDateTime, formatTimeOnly } from '@/lib/datetime'
import type { ActivityDetail, OpenVoting } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Vote } from 'lucide-react'

interface ActivityVotingCardProps {
  openVoting: OpenVoting
  activity: ActivityDetail
  isOrganizer: boolean
  onAddManualOption: (date: string) => Promise<void>
}

export function ActivityVotingCard({
  openVoting,
  activity,
  isOrganizer,
  onAddManualOption,
}: ActivityVotingCardProps) {
  const [manualOptionDate, setManualOptionDate] = useState('')
  const [manualOptionBusy, setManualOptionBusy] = useState(false)
  const [manualOptionError, setManualOptionError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setManualOptionError(null)
    if (!manualOptionDate) return
    setManualOptionBusy(true)
    try {
      await onAddManualOption(manualOptionDate)
      setManualOptionDate('')
    } catch (err) {
      setManualOptionError(err instanceof Error ? err.message : 'No se pudo agregar la alternativa')
    } finally {
      setManualOptionBusy(false)
    }
  }

  const allowedDateRangeText = `Fechas permitidas: ${formatDate(activity.scheduledAt)} al ${formatDate(
    addDays(activity.scheduledAt, activity.maxDaysAfter),
  )} (${formatTimeOnly(activity.allowedFrom)} - ${formatTimeOnly(activity.allowedTo)} hs).`

  return (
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
            onSubmit={(e) => {
              handleSubmit(e)
            }}
          >
            <p className="text-xs font-bold text-amber-950">
              Agregar alternativa (Organizador)
            </p>
            <p className="text-[11px] font-medium text-amber-900">
              {allowedDateRangeText}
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
  )
}
