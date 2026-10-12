import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getActivity, getApiErrorMessage } from '@/lib/api'
import type { ActivityDetail } from '@/lib/types'
import { CreateActivityPage } from '@/pages/CreateActivityPage'

export function EditActivityPage() {
  const { externalId = '' } = useParams<{ externalId: string }>()
  const [activity, setActivity] = useState<ActivityDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    getActivity(externalId)
      .then((detail) => {
        if (!cancelled) setActivity(detail)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'No se pudo cargar la actividad'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [externalId])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="animate-pulse text-sm font-medium text-slate-600">Cargando actividad…</p>
      </div>
    )
  }

  if (error || !activity) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-sm font-medium text-destructive" role="alert">
          {error ?? 'Actividad no encontrada'}
        </p>
        <Link to="/" className="text-sm text-primary hover:underline">
          Volver a explorar
        </Link>
      </div>
    )
  }

  return <CreateActivityPage key={activity.externalId} initial={activity} />
}
