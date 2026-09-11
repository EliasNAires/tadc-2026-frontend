import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    '-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
    isActive
      ? 'border-primary text-brand-navy'
      : 'border-transparent text-muted-foreground hover:text-brand-navy',
  )

export function AdminSubnav() {
  return (
    <nav
      className="mb-6 flex gap-1 border-b border-border"
      aria-label="Secciones de administración"
    >
      <NavLink to="/admin" end className={tabClass}>
        Estadísticas
      </NavLink>
      <NavLink to="/admin/users" className={tabClass}>
        Usuarios
      </NavLink>
    </nav>
  )
}
