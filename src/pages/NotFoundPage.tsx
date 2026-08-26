import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-bold text-brand-navy">Página no encontrada</h1>
      <p className="text-muted-foreground">La ruta no existe en PlanCast.</p>
      <Link
        to="/"
        className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Ir a Explorar
      </Link>
    </div>
  )
}
