import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type FormFieldProps = {
  label: ReactNode
  htmlFor: string
  hint?: ReactNode
  invalid?: boolean
  /** Reemplaza al hint; el control debe apuntar a `{htmlFor}-error` con `aria-describedby`. */
  error?: string
  className?: string
  children: ReactNode
}

export function FormField({
  label,
  htmlFor,
  hint,
  invalid,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${htmlFor}-hint`}
          className={cn('text-xs', invalid ? 'text-destructive' : 'text-muted-foreground')}
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}
