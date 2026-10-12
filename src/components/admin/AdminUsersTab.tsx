import { useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { AdminForbidden } from '@/components/admin/AdminForbidden'
import { AdminSubnav } from '@/components/admin/AdminSubnav'
import { RefreshingIndicator } from '@/components/RefreshingIndicator'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAdminUsers, useAssignUserRole } from '@/hooks/queries/admin'
import { getApiErrorCode, getApiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Role, UserResponse } from '@/lib/types'

type RoleFilter = 'all' | Role

function permissionLabel(role: Role): string {
  return role === 'ADMIN' ? 'Administrador' : 'Usuario'
}

export function AdminUsersTab() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [actionForbidden, setActionForbidden] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const usersQuery = useAdminUsers({
    q,
    role: roleFilter === 'all' ? undefined : roleFilter,
    page,
    size: 20,
  })
  const assignRoleMutation = useAssignUserRole()

  const items = usersQuery.data?.items ?? []
  const size = usersQuery.data?.size ?? 20
  const total = usersQuery.data ? (usersQuery.data.total ?? usersQuery.data.totalElements) : 0
  const totalPages = total === 0 ? 0 : Math.ceil(total / size)
  const loading = usersQuery.isPending
  const refreshing = usersQuery.isFetching && !usersQuery.isPending
  const apiForbidden = actionForbidden || getApiErrorCode(usersQuery.error) === 'ADMIN_REQUIRED'
  const error =
    actionError ??
    (usersQuery.error && !usersQuery.data
      ? getApiErrorMessage(usersQuery.error, 'No se pudo cargar el listado')
      : null)
  const busyId = assignRoleMutation.isPending ? assignRoleMutation.variables?.id : null

  async function handleRoleChange(target: UserResponse) {
    const nextRole: Role = target.role === 'ADMIN' ? 'USER' : 'ADMIN'
    setSuccess(null)
    setActionError(null)
    try {
      await assignRoleMutation.mutateAsync({ id: target.id, role: nextRole })
      setSuccess(
        nextRole === 'ADMIN'
          ? 'Listo, esa persona ya es administradora.'
          : 'Listo, esa persona ya no es administradora.',
      )
    } catch (err) {
      if (getApiErrorCode(err) === 'ADMIN_REQUIRED') {
        setActionForbidden(true)
      } else {
        setActionError(getApiErrorMessage(err, 'No se pudo actualizar el permiso'))
      }
    }
  }

  if (apiForbidden) {
    return <AdminForbidden title="Usuarios" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Usuarios</h1>
        <p className="text-muted-foreground">Asigná o quitá el acceso de administrador.</p>
      </div>

      <AdminSubnav />

      <div
        className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-brand-navy"
        role="status"
      >
        Solo administradores pueden gestionar estos permisos. No podés cambiar tu propio acceso.
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs">
          <label htmlFor="admin-user-search" className="font-semibold text-slate-500">
            Buscar:
          </label>
          <input
            id="admin-user-search"
            type="search"
            placeholder="Nombre o email"
            value={q}
            onChange={(e) => {
              setPage(0)
              setQ(e.target.value)
            }}
            className="h-8 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground placeholder:text-muted-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="hidden h-5 w-px bg-border sm:block" />

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500">Permiso:</span>
          {(
            [
              ['all', 'Todos'],
              ['ADMIN', 'Administradores'],
              ['USER', 'Usuarios'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={cn(
                'rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                roleFilter === value
                  ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-2xs'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted',
              )}
              onClick={() => {
                setPage(0)
                setRoleFilter(value)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {success ? (
        <p className="text-sm text-emerald-700" role="status">
          {success}
        </p>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Listado</CardTitle>
          <CardDescription>
            {loading ? (
              'Cargando…'
            ) : refreshing ? (
              <RefreshingIndicator active />
            ) : (
              `${total.toLocaleString('es-AR')} personas registradas`
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <p className="text-sm text-muted-foreground">Cargando personas…</p> : null}

          {!loading && items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay personas que coincidan con la búsqueda.
            </p>
          ) : null}

          {!loading && items.length > 0 ? (
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const isSelf = item.id === user?.id
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-semibold text-brand-navy">{item.username}</p>
                      <p className="text-sm text-muted-foreground">{item.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="outline"
                        className={
                          item.role === 'ADMIN'
                            ? 'border-sky-200 bg-sky-50 text-sky-800'
                            : 'border-border bg-muted text-muted-foreground'
                        }
                      >
                        {permissionLabel(item.role)}
                      </Badge>
                      {isSelf ? (
                        <span className="text-sm font-medium text-muted-foreground">Sos vos</span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant={item.role === 'ADMIN' ? 'outline' : 'default'}
                          disabled={busyId === item.id}
                          onClick={() => handleRoleChange(item)}
                        >
                          {item.role === 'ADMIN' ? 'Quitar administrador' : 'Hacer administrador'}
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {totalPages > 1 ? (
            <nav
              className="mt-4 flex flex-wrap items-center justify-between gap-3"
              aria-label="Paginación del listado"
            >
              <p className="text-sm text-muted-foreground">
                Página {page + 1} de {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page === 0 || loading}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page + 1 >= totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </nav>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
