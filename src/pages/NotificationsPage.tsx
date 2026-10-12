import { useEffect, useState } from 'react'
import { CheckCheck, RefreshCw } from 'lucide-react'
import { NotificationItemCard } from '@/components/NotificationItemCard'
import { RefreshingIndicator } from '@/components/RefreshingIndicator'
import { Button } from '@/components/ui/button'
import { useNotification } from '@/context/NotificationContext'
import { cn } from '@/lib/utils'

export function NotificationsPage() {
  const {
    items,
    activeTab,
    loading,
    refreshing,
    loadError,
    actionLoading,
    actionError,
    setActiveTab,
    fetchItems,
    markAsRead,
    markBulkAsRead,
    clearActionError,
    registerPage,
    unregisterPage,
  } = useNotification()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Registrar página activa en el NotificationContext
  useEffect(() => {
    registerPage()
    return () => unregisterPage()
  }, [registerPage, unregisterPage])

  // Limpiar selección cuando cambian los items
  useEffect(() => {
    setSelectedIds((prev) => {
      const validIds = new Set(items.map((i) => i.externalId))
      const next = new Set<string>()
      for (const id of prev) {
        if (validIds.has(id)) next.add(id)
      }
      return next
    })
  }, [items])

  function handleToggleSelect(externalId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(externalId)) {
        next.delete(externalId)
      } else {
        next.add(externalId)
      }
      return next
    })
  }

  function handleSelectAll() {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(items.map((i) => i.externalId)))
    }
  }

  async function handleMarkSingle(externalId: string) {
    try {
      await markAsRead(externalId)
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(externalId)
        return next
      })
    } catch {
      // El error se maneja y expone desde el contexto
    }
  }

  async function handleMarkSelected() {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    try {
      await markBulkAsRead(ids)
      setSelectedIds(new Set())
    } catch {
      // El error se maneja y expone desde el contexto
    }
  }

  const allSelected = items.length > 0 && selectedIds.size === items.length
  const someSelected = selectedIds.size > 0 && selectedIds.size < items.length

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Notificaciones</h1>
        <p className="text-muted-foreground">
          Revisá tus avisos sobre clima, votaciones y cambios de tus actividades.
        </p>
      </div>

      {/* Tabs de Filtro */}
      <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={cn(
              'rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              activeTab === 'unread'
                ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                : 'border-border bg-background text-muted-foreground hover:bg-muted',
            )}
            onClick={() => setActiveTab('unread')}
          >
            No vistas
          </button>
          <button
            type="button"
            className={cn(
              'rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              activeTab === 'read'
                ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                : 'border-border bg-background text-muted-foreground hover:bg-muted',
            )}
            onClick={() => setActiveTab('read')}
          >
            Vistas
          </button>
          <RefreshingIndicator active={refreshing} className="ml-1" />
        </div>

        {items.length > 0 && activeTab === 'unread' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={selectedIds.size === 0 || actionLoading}
            onClick={handleMarkSelected}
            className="h-8 text-xs font-semibold"
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Marcar como leídas {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
          </Button>
        )}
      </div>

      {/* Alerta de Error en Acción puntual */}
      {actionError && (
        <div className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={clearActionError}
            className="font-bold underline ml-2 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Barra de Selección Masiva (solo en No Vistas) */}
      {items.length > 0 && activeTab === 'unread' && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) => {
                if (el) el.indeterminate = someSelected
              }}
              onChange={handleSelectAll}
              disabled={actionLoading}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
            />
            <span>
              {allSelected
                ? 'Deseleccionar todas'
                : selectedIds.size > 0
                  ? `${selectedIds.size} de ${items.length} seleccionadas`
                  : 'Seleccionar todas'}
            </span>
          </label>

          <span className="font-medium">
            {items.length} {items.length === 1 ? 'notificación' : 'notificaciones'}
          </span>
        </div>
      )}

      {/* Estado: Cargando inicial */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">
          Cargando notificaciones…
        </div>
      ) : loadError ? (
        /* Estado: Error de carga */
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-center space-y-3">
          <p className="text-sm font-medium text-destructive" role="alert">
            {loadError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchItems}
            className="text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Reintentar
          </Button>
        </div>
      ) : items.length === 0 ? (
        /* Estado: Vacío */
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-sm font-semibold text-brand-navy">
            {activeTab === 'unread'
              ? 'No tenés notificaciones nuevas'
              : 'No tenés notificaciones leídas'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {activeTab === 'unread'
              ? 'Estás al día con los avisos y cambios en tus actividades.'
              : 'Las notificaciones que marques como vistas van a mostrarse acá.'}
          </p>
        </div>
      ) : (
        /* Lista de Notificaciones */
        <div className="space-y-3">
          {items.map((notification) => (
            <NotificationItemCard
              key={notification.externalId}
              notification={notification}
              selected={selectedIds.has(notification.externalId)}
              onToggleSelect={handleToggleSelect}
              onMarkAsRead={handleMarkSingle}
              disabled={actionLoading}
            />
          ))}
        </div>
      )}
    </div>
  )
}
