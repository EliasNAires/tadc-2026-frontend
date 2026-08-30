import { CheckCircle2, Users } from 'lucide-react'

interface QuorumIndicatorProps {
  totalVotes: number
  requiredQuorum: number
}

export function QuorumIndicator({ totalVotes, requiredQuorum }: QuorumIndicatorProps) {
  const isQuorumReached = totalVotes >= requiredQuorum
  const missingVotes = Math.max(0, requiredQuorum - totalVotes)
  const percentage = Math.min(100, Math.round((totalVotes / requiredQuorum) * 100))

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Users className="h-4 w-4 text-slate-500" />
          <span>Quórum Absoluto</span>
        </div>
        {isQuorumReached ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Alcanzado ({totalVotes}/{requiredQuorum})
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-300">
            Pendiente ({totalVotes}/{requiredQuorum} votos)
          </span>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full transition-all duration-300 ${
              isQuorumReached ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <p className="text-[11px] font-medium text-slate-500 text-right">
          {isQuorumReached
            ? `Quórum cumplido con ${totalVotes} voto(s)`
            : `Faltan ${missingVotes} voto(s) para alcanzar el quórum mínimo`}
        </p>
      </div>
    </div>
  )
}
