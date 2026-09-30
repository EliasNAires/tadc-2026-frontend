import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  formatDateTime,
  formatRelativeTime,
  subtractHours,
} from '@/lib/datetime'
import { CalendarClock, Clock, Users, Vote } from 'lucide-react'

interface ActivityDeadlinesCardProps {
  scheduledAt: string
  joinClosesHoursBefore: number
  leaveClosesHoursBefore: number
  votingClosesHoursBefore: number
  requiredQuorum: number
}

export function ActivityDeadlinesCard({
  scheduledAt,
  joinClosesHoursBefore,
  leaveClosesHoursBefore,
  votingClosesHoursBefore,
  requiredQuorum,
}: ActivityDeadlinesCardProps) {
  const joinDeadline = subtractHours(scheduledAt, joinClosesHoursBefore)
  const leaveDeadline = subtractHours(scheduledAt, leaveClosesHoursBefore)
  const votingDeadline = subtractHours(scheduledAt, votingClosesHoursBefore)

  return (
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
                {formatDateTime(joinDeadline)}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                {formatRelativeTime(joinDeadline)}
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
                {formatDateTime(leaveDeadline)}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                {formatRelativeTime(leaveDeadline)}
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
                {formatDateTime(votingDeadline)}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                {formatRelativeTime(votingDeadline)}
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
                {requiredQuorum} participantes
              </p>
              <p className="text-[11px] text-slate-600">Mínimo para aprobar alternativas</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
