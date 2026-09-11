import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { AdminForbidden } from '@/components/admin/AdminForbidden'

export function AdminLayout() {
  const { isAdmin } = useAuth()
  const { pathname } = useLocation()

  if (!isAdmin) {
    return <AdminForbidden title={pathname.includes('/users') ? 'Usuarios' : 'Administración'} />
  }

  return <Outlet />
}
