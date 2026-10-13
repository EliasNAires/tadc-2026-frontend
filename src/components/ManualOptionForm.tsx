import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { addDays, formatDate, formatTimeOnly } from '@/lib/datetime'
import type { ActivityDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ManualOptionFormProps {
  activity: ActivityDetail
  onAdd: (date: string) => Promise<void>
  className?: string
}

/** Formulario del organizador para agregar una alternativa manual a la votación abierta. */
export function ManualOptionForm({ activity, onAdd, className }: ManualOptionFormProps) {
  const [manualOptionDate, setManualOptionDate] = useState('')
  const [manualOptionBusy, setManualOptionBusy] = useState(false)
  const [manualOptionError, setManualOptionError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setManualOptionError(null)
    if (!manualOptionDate) return
    setManualOptionBusy(true)
    try {
      await onAdd(manualOptionDate)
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
    <form
      className={cn('space-y-3 border-t border-amber-200 pt-4', className)}
      onSubmit={(e) => {
        handleSubmit(e)
      }}
    >
      <p className="text-xs font-bold text-amber-950">Agregar alternativa (Organizador)</p>
      <p className="text-[11px] font-medium text-amber-900">{allowedDateRangeText}</p>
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
  )
}
