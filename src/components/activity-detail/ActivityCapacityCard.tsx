import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AlertTriangle, CheckCircle2, Users } from 'lucide-react'

interface ActivityCapacityCardProps {
  participantsCount: number
  minParticipants: number
  maxParticipants: number
  requiredQuorum: number
}

export function ActivityCapacityCard({
  participantsCount,
  minParticipants,
  maxParticipants,
  requiredQuorum,
}: ActivityCapacityCardProps) {
  const occupancyPercentage = Math.min(
    100,
    Math.round((participantsCount / maxParticipants) * 100)
  )
  const isQuorumMet = participantsCount >= requiredQuorum

  return (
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
            {participantsCount} / {maxParticipants}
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
            <span>Mínimo: {minParticipants}</span>
            <span>Ocupación: {occupancyPercentage}%</span>
            <span>Máximo: {maxParticipants}</span>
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
              ({participantsCount} de {requiredQuorum} necesarios para confirmar el evento)
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
