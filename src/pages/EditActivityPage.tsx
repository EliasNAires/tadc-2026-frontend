import { Link, useParams } from 'react-router-dom'
import { useActivity } from '@/hooks/queries/activities'
import { getApiErrorMessage } from '@/lib/api'
import { CreateActivityPage } from '@/pages/CreateActivityPage'

export function EditActivityPage() {
  const { externalId = '' } = useParams<{ externalId: string }>()
  // Siempre la versión actual al entrar y, una vez cargado el form, ningún refetch
  // en segundo plano: lo que el usuario está editando no se toca.
  const activityQuery = useActivity(externalId, {
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  })
  const activity = activityQuery.data

  if (activityQuery.isError) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-sm font-medium text-destructive" role="alert">
          {getApiErrorMessage(activityQuery.error, 'No se pudo cargar la actividad')}
        </p>
        <Link to="/" className="text-sm text-primary hover:underline">
          Volver a explorar
        </Link>
      </div>
    )
  }

  if (!activityQuery.isFetchedAfterMount || !activity) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="animate-pulse text-sm font-medium text-slate-600">Cargando actividad…</p>
      </div>
    )
  }

  return <CreateActivityPage key={activity.externalId} initial={activity} />
}
