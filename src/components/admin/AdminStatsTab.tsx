import { AdminForbidden } from '@/components/admin/AdminForbidden'
import { AdminSubnav } from '@/components/admin/AdminSubnav'
import { RefreshingIndicator } from '@/components/RefreshingIndicator'
import { StatusBadge } from '@/components/StatusBadge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAdminStatistics } from '@/hooks/queries/admin'
import { getApiErrorCode, getApiErrorMessage } from '@/lib/api'
import type { ActivityStatus } from '@/lib/types'

const STATUS_ORDER: ActivityStatus[] = [
  'PROPUESTA',
  'CONFIRMADA',
  'REPROGRAMADA',
  'CANCELADA',
  'FINALIZADA',
]

const WEATHER_PROVIDERS = [
  ['OPEN_METEO', 'Open-Meteo'],
  ['OPENWEATHERMAP', 'OpenWeatherMap'],
  ['VISUALCROSSING', 'Visual Crossing'],
  ['LEGACY', 'Legacy'],
] as const

function formatCount(value: number): string {
  return value.toLocaleString('es-AR')
}

export function AdminStatsTab() {
  const statsQuery = useAdminStatistics()
  const stats = statsQuery.data ?? null
  const loading = statsQuery.isPending
  const refreshing = statsQuery.isFetching && !statsQuery.isPending
  const apiForbidden = getApiErrorCode(statsQuery.error) === 'ADMIN_REQUIRED'
  const error =
    statsQuery.error && !stats
      ? getApiErrorMessage(statsQuery.error, 'No se pudieron cargar las métricas')
      : null

  if (apiForbidden) {
    return <AdminForbidden />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Administración</h1>
        <p className="text-muted-foreground">Métricas agregadas de uso de la plataforma.</p>
      </div>

      <AdminSubnav />

      <div
        className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-brand-navy"
        role="status"
      >
        Panel restringido: solo administradores pueden ver estas estadísticas.
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Cargando métricas…</p> : null}
      {refreshing ? <RefreshingIndicator active /> : null}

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

          <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
            <Card className="h-full">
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

            <div className="grid gap-6 lg:h-full lg:grid-rows-3">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>Notificaciones</CardTitle>
                  <CardDescription>Avisos en bandeja de usuarios</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-[0.6875rem] font-extrabold uppercase tracking-wide text-slate-500">
                      Notificaciones enviadas
                    </p>
                    <p className="mt-1 text-2xl font-bold text-brand-navy">
                      {formatCount(stats.notificationsTotal)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Avisos en bandeja de usuarios
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full lg:row-span-2">
                <CardHeader>
                  <CardTitle>Clima</CardTitle>
                  <CardDescription>
                    Total, caché (total menos proveedores) y cada servicio
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3">
                    <div className="rounded-xl border border-border bg-muted/40 p-3">
                      <p className="text-[0.6875rem] font-extrabold uppercase tracking-wide text-slate-500">
                        Consultas de clima
                      </p>
                      <p className="mt-1 text-2xl font-bold text-brand-navy">
                        {formatCount(stats.weatherObservationsTotal)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Total de observaciones registradas
                      </p>
                    </div>
                    <ul className="grid gap-2">
                      <li className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
                        <span className="text-sm font-medium text-brand-navy">Desde caché</span>
                        <strong className="text-lg text-brand-navy">
                          {formatCount(stats.weatherObservationsCached)}
                        </strong>
                      </li>
                      {WEATHER_PROVIDERS.map(([key, label]) => (
                        <li
                          key={key}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5"
                        >
                          <span className="text-sm font-medium text-brand-navy">{label}</span>
                          <strong className="text-lg text-brand-navy">
                            {formatCount(stats.weatherByProvider?.[key] ?? 0)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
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
