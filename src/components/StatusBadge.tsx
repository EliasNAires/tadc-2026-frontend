import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const STATUS_LABELS: Record<string, string> = {
  PROPUESTA: 'Propuesta',
  CONFIRMADA: 'Confirmada',
  REPROGRAMADA: 'Reprogramada',
  CANCELADA: 'Cancelada',
  FINALIZADA: 'Finalizada',
}

const STATUS_CLASS: Record<string, string> = {
  PROPUESTA: 'border-amber-300 bg-amber-50 text-amber-900',
  CONFIRMADA: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  REPROGRAMADA: 'border-sky-300 bg-sky-50 text-sky-900',
  CANCELADA: 'border-rose-300 bg-rose-50 text-rose-900',
  FINALIZADA: 'border-border bg-muted text-muted-foreground',
}

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(STATUS_CLASS[status] ?? 'border-border bg-muted text-foreground', className)}
    >
      {statusLabel(status)}
    </Badge>
  )
}
