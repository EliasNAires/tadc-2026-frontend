/**
 * Validación mínima de email y derivación del username (ADR-039).
 *
 * El backend no valida el formato del email a propósito, pero sí deriva el username
 * de la parte anterior a la `@`. El front valida lo mínimo para poder anticipar ese
 * username en pantalla sin mostrar algo distinto de lo que va a guardar el backend.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(normalizeEmail(email))
}

/** Misma regla que AuthService.deriveUsername: lo anterior al primer `@`. */
export function deriveUsernameFromEmail(email: string): string | null {
  const normalized = normalizeEmail(email)
  if (!isValidEmail(normalized)) return null
  const at = normalized.indexOf('@')
  const derived = at > 0 ? normalized.slice(0, at) : ''
  return derived || null
}
