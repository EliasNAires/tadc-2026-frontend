import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { getApiErrorMessage, getJoinPreview, joinActivity } from '@/lib/api'
import { formatDateTime } from '@/lib/datetime'
import type { JoinPreview } from '@/lib/types'

export function JoinActivityPage() {
  const { externalId = '' } = useParams<{ externalId: string }>()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [preview, setPreview] = useState<JoinPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)

  const redirectPath = `/activities/${externalId}/join`

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getJoinPreview(externalId)
        if (!cancelled) setPreview(data)
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'No se pudo cargar la invitación'))
          setPreview(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [externalId])

  async function handleJoin() {
    setJoining(true)
    setError(null)
    try {
      await joinActivity(externalId)
      navigate(`/activities/${externalId}`, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo sumar a la actividad'))
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Cargando invitación…</p>
  }

  if (error && !preview) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    )
  }

  if (!preview) return null

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">Te invitaron a una actividad</h1>
        <p className="text-muted-foreground">Sumate con tu cuenta de PlanCast.</p>
      </div>

      <Card>
        <CardHeader>
          <StatusBadge status={preview.status} className="w-fit" />
          <CardTitle className="pt-2">{preview.title}</CardTitle>
          <CardDescription>
            {formatDateTime(preview.scheduledAt)} · {preview.locationName} ·{' '}
            {preview.participantsCount}/{preview.maxParticipants} participantes
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Podés sumarte hasta {preview.joinClosesHoursBefore} h antes de que empiece ·
          Si te arrepentís, podés bajarte hasta {preview.leaveClosesHoursBefore} h antes
        </CardContent>
      </Card>

      {!isAuthenticated ? (
        <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm">Para sumarte necesitás iniciar sesión o crear una cuenta.</p>
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/login?redirect=${encodeURIComponent(redirectPath)}`}
              className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Iniciar sesión y sumarme
            </Link>
            <Link
              to={`/register?redirect=${encodeURIComponent(redirectPath)}`}
              className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold"
            >
              Registrarme
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={joining} onClick={() => void handleJoin()}>
            {joining ? 'Sumándome…' : 'Sumarme ahora'}
          </Button>
          <Link
            to={`/activities/${externalId}`}
            className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold"
          >
            Ver detalle
          </Link>
        </div>
      )}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
