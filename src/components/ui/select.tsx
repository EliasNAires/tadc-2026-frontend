import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export type SelectProps = ComponentProps<'select'>

export function Select({ className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm',
        className,
      )}
      {...props}
    />
  )
}
