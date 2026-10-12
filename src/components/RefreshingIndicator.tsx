import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type RefreshingIndicatorProps = {
  active: boolean
  className?: string
}

/**
 * Refetch en segundo plano con datos de la caché a la vista (F-027). Inactivo queda
 * `invisible` y no se desmonta, así la barra donde vive no cambia de ancho.
 */
export function RefreshingIndicator({ active, className }: RefreshingIndicatorProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-hidden={!active}
      className={cn(
        'inline-flex items-center gap-1 text-xs text-muted-foreground',
        !active && 'invisible',
        className,
      )}
    >
      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      Actualizando…
    </span>
  )
}
