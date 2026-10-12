/** Atributos de accesibilidad de un control con error, alineados con el `id` que pinta `FormField`. */
export function fieldErrorProps(htmlFor: string, error?: string) {
  return error ? { 'aria-invalid': true, 'aria-describedby': `${htmlFor}-error` } : {}
}
