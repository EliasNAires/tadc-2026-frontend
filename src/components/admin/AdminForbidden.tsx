import { Link } from 'react-router-dom'

export function AdminForbidden({ title = 'Administración' }: { title?: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand-navy">{title}</h1>
      <p className="text-sm text-destructive" role="alert">
        No tenés permisos para ver esta sección
      </p>
      <Link to="/me/activities" className="text-sm font-semibold text-primary hover:underline">
        Ir a Mis actividades
      </Link>
    </div>
  )
}
