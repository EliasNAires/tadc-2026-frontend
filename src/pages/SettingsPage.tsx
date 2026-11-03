import { useEffect, useState } from 'react'
import { CloudSun, Loader2, ServerCog } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  getApiErrorMessage,
  getWeatherProviderPreference,
  updateWeatherProviderPreference,
} from '@/lib/api'
import type { WeatherProviderPreference } from '@/lib/types'
import { cn } from '@/lib/utils'

type Option = {
  value: WeatherProviderPreference
  title: string
  description: string
  icon: typeof CloudSun
}

const OPTIONS: Option[] = [
  {
    value: 'CURRENT',
    title: 'Proveedor actual',
    description:
      'El servicio de pronóstico que PlanCast usa por defecto. Es el más estable y es la opción recomendada.',
    icon: CloudSun,
  },
  {
    value: 'LEGACY',
    title: 'Proveedor legacy',
    description:
      'El servicio heredado. Puede tardar, fallar o no estar disponible; si eso pasa, PlanCast te muestra el pronóstico del servicio por defecto.',
    icon: ServerCog,
  },
]

export function SettingsPage() {
  const [selected, setSelected] = useState<WeatherProviderPreference | null>(null)
  const [saved, setSaved] = useState<WeatherProviderPreference | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getWeatherProviderPreference()
        if (cancelled) return
        setSelected(data.provider)
        setSaved(data.provider)
      } catch (error) {
        if (cancelled) return
        setLoadError(getApiErrorMessage(error, 'No se pudo cargar tu preferencia'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const dirty = selected !== null && selected !== saved

  async function handleSave() {
    if (selected === null || !dirty) return
    setSaving(true)
    setSaveError(null)
    setSavedMessage(false)
    try {
      const data = await updateWeatherProviderPreference(selected)
      setSelected(data.provider)
      setSaved(data.provider)
      setSavedMessage(true)
    } catch (error) {
      setSaveError(getApiErrorMessage(error, 'No se pudo guardar tu preferencia'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="text-2xl font-bold text-brand-navy">Ajustes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Preferencias que sólo afectan a tu cuenta.
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Proveedor de clima</CardTitle>
          <CardDescription>
            Elegí qué servicio consulta PlanCast para el clima y el pronóstico de tus actividades.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-0">
          {loading ? (
            <p className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Cargando tu preferencia…
            </p>
          ) : loadError ? (
            <p role="alert" className="py-4 text-sm font-medium text-destructive">
              {loadError}
            </p>
          ) : (
            <>
              <div role="radiogroup" aria-label="Proveedor de clima" className="grid gap-3">
                {OPTIONS.map((option) => {
                  const Icon = option.icon
                  const active = selected === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={saving}
                      onClick={() => {
                        setSelected(option.value)
                        setSavedMessage(false)
                        setSaveError(null)
                      }}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        'disabled:cursor-not-allowed disabled:opacity-60',
                        active
                          ? 'border-primary bg-primary/5'
                          : 'border-border bg-background hover:border-slate-300 hover:bg-muted',
                      )}
                    >
                      <Icon
                        className={cn(
                          'mt-0.5 h-5 w-5 shrink-0',
                          active ? 'text-primary' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-sm font-semibold',
                              active ? 'text-primary' : 'text-foreground',
                            )}
                          >
                            {option.title}
                          </span>
                          {saved === option.value ? (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                              En uso
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button type="button" onClick={handleSave} disabled={!dirty || saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Guardando…
                    </>
                  ) : (
                    'Guardar'
                  )}
                </Button>
                {savedMessage ? (
                  <p role="status" className="text-sm font-medium text-muted-foreground">
                    Preferencia guardada.
                  </p>
                ) : null}
                {saveError ? (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {saveError}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
