export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatTimeHm(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

/** Date → valor de `<input type="datetime-local">` en hora local, ej. "2026-10-12T18:00". */
export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** datetime-local value → true si es posterior al momento actual. */
export function isFutureLocalDateTime(value: string): boolean {
  return new Date(value).getTime() > Date.now()
}

/** datetime-local value → Instant ISO-8601 UTC */
export function localDateTimeToIso(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error('Fecha inválida')
  }
  return date.toISOString()
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1)
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(date)
}

/** scheduledAt (ISO) menos N horas → ISO. Para mostrar plazos como fecha/hora concreta (FED-021). */
export function subtractHours(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() - hours * 60 * 60 * 1000).toISOString()
}

/** Duración ISO-8601 simple tipo "PT24H" → horas. Devuelve null si no matchea el formato esperado. */
export function parseIsoDurationHours(duration: string): number | null {
  const match = /^PT(\d+)H$/.exec(duration)
  return match ? Number(match[1]) : null
}

/** ISO → solo fecha (sin horario), ej. "22 de agosto de 2026". */
export function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(new Date(iso))
  } catch {
    return iso
  }
}

/** iso + N días → ISO. Para describir el rango máximo de reprogramación (maxDaysAfter). */
export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 24 * 60 * 60 * 1000).toISOString()
}

/** "09:00:00" / "09:00" → "09:00". */
export function formatTimeOnly(time: string): string {
  return time.slice(0, 5)
}

/** Muestra el tiempo restante relativo hasta una fecha límite ISO (ej: "Cierra en 8 horas", "Cierra en 2 días", "Plazo vencido"). */
export function formatRelativeTime(targetIso: string): string {
  try {
    const target = new Date(targetIso).getTime()
    const now = Date.now()
    const diffMs = target - now

    if (diffMs <= 0) {
      return 'Plazo vencido'
    }

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffHours < 24) {
      if (diffHours === 0) {
        const diffMins = Math.max(1, Math.floor(diffMs / (1000 * 60)))
        return diffMins === 1 ? 'Cierra en 1 minuto' : `Cierra en ${diffMins} minutos`
      }
      return diffHours === 1 ? 'Cierra en 1 hora' : `Cierra en ${diffHours} horas`
    }

    return diffDays === 1 ? 'Cierra en 1 día' : `Cierra en ${diffDays} días`
  } catch {
    return targetIso
  }
}
