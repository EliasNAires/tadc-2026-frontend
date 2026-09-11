import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { AdminSubnav } from '@/components/admin/AdminSubnav'
import { StatusBadge } from '@/components/StatusBadge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { getAdminStatistics, getApiErrorCode, getApiErrorMessage } from '@/lib/api'
import type { ActivityStatus, AdminStatistics } from '@/lib/types'

const STATUS_ORDER: ActivityStatus[] = [
  'PROPUESTA',
  'CONFIRMADA',
  'REPROGRAMADA',
  'CANCELADA',
  'FINALIZADA',
]

function formatCount(value: number): string {
  return value.toLocaleString('es-AR')
}

export function AdminStatsPage() {
  const { isAdmin } = useAuth()
  const [stats, setStats] = useState<AdminStatistics | null>(null)
  const [loading, setLoading] = useState(isAdmin)
  const [apiForbidden, setApiForbidden] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const forbidden = !isAdmin || apiForbidden

  useEffect(() => {
    if (!isAdmin) {
      return
    }

    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      setApiForbidden(false)
      try {
        const data = await getAdminStatistics()
        if (!cancelled) setStats(data)
      } catch (err) {
        if (cancelled) return
        if (getApiErrorCode(err) === 'ADMIN_REQUIRED') {
          setApiForbidden(true)
          setStats(null)
        } else {
          setError(getApiErrorMessage(err, 'No se pudieron cargar las métricas'))
          setStats(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  if (forbidden) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-brand-navy">Administración</h1>
        <p className="text-sm text-destructive" role="alert">
          No tenés permisos para ver esta sección
        </p>
        <Link to="/me/activities" className="text-sm font-semibold text-primary hover:underline">
          Ir a Mis actividades
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Administración</h1>
        <p className="text-muted-foreground">Métricas agregadas de uso de la plataforma.</p>
      </div>

      <AdminSubnav />

      <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-brand-navy" role="status">
        Panel restringido: solo administradores pueden ver estas estadísticas.
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando métricas…</p>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {stats ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Resumen general</CardTitle>
              <CardDescription>Totales principales de actividades y usuarios</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatBox value={stats.activitiesTotal} label="Actividades totales" />
                <StatBox value={stats.activitiesActiveToday} label="Activas hoy" />
                <StatBox value={stats.usersTotal} label="Usuarios registrados" />
                <StatBox value={stats.rescheduledLast7d} label="Reprogramadas (7 días)" />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Actividades por estado</CardTitle>
                <CardDescription>Desglose del total de actividades registradas</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2">
                  {STATUS_ORDER.map((status) => (
                    <li
                      key={status}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5"
                    >
                      <StatusBadge status={status} />
                      <strong className="text-lg text-brand-navy">
                        {formatCount(stats.byStatus[status] ?? 0)}
                      </strong>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Servicios e integraciones</CardTitle>
                <CardDescription>Uso de clima y notificaciones en el período acumulado</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-[0.6875rem] font-extrabold uppercase tracking-wide text-slate-500">
                      Consultas de clima
                    </p>
                    <p className="mt-1 text-2xl font-bold text-brand-navy">
                      {formatCount(stats.weatherObservationsTotal)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Observaciones registradas</p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-[0.6875rem] font-extrabold uppercase tracking-wide text-slate-500">
                      Notificaciones enviadas
                    </p>
                    <p className="mt-1 text-2xl font-bold text-brand-navy">
                      {formatCount(stats.notificationsTotal)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Avisos en bandeja de usuarios</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  )
}

function StatBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-lg bg-muted px-4 py-4 text-center">
      <div className="text-3xl font-bold text-primary">{formatCount(value)}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  )
}
