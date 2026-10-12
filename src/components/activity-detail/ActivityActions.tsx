import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Check, Pencil, Share2, Trash2, UserMinus, UserPlus } from 'lucide-react'

interface ActivityActionsProps {
  externalId: string
  status: string
  isOrganizer: boolean
  canEdit: boolean
  isParticipant: boolean
  isAuthenticated: boolean
  busy: boolean
  actionError: string | null
  onJoin: () => void | Promise<void>
  onLeave: () => void | Promise<void>
  onCancel: () => void | Promise<void>
}

export function ActivityActions({
  externalId,
  status,
  isOrganizer,
  canEdit,
  isParticipant,
  isAuthenticated,
  busy,
  actionError,
  onJoin,
  onLeave,
  onCancel,
}: ActivityActionsProps) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)

  const canJoinLeave =
    isAuthenticated && !isOrganizer && status !== 'CANCELADA' && status !== 'FINALIZADA'

  async function copyInvite() {
    setCopyError(null)
    const url = `${window.location.origin}/activities/${externalId}/join`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopyError('No se pudo copiar el link')
    }
  }

  const displayedError = actionError || copyError

  return (
    <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
      <Button
        type="button"
        variant="outline"
        className="h-10 rounded-xl border-slate-300 bg-white font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
        onClick={() => {
          copyInvite()
        }}
      >
        {copied ? (
          <>
            <Check className="mr-2 h-4 w-4 text-emerald-600" />
            Link copiado
          </>
        ) : (
          <>
            <Share2 className="mr-2 h-4 w-4 text-slate-600" />
            Compartir invitación
          </>
        )}
      </Button>

      {canJoinLeave ? (
        !isParticipant ? (
          <Button
            type="button"
            disabled={busy}
            className="h-10 rounded-xl bg-primary px-6 font-semibold shadow-xs hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
            onClick={() => {
              onJoin()
            }}
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Sumarme a la actividad
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            className="h-10 rounded-xl border-rose-300 bg-rose-50 font-semibold text-rose-800 hover:bg-rose-100 hover:border-rose-400 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
            onClick={() => {
              onLeave()
            }}
          >
            <UserMinus className="mr-2 h-4 w-4" />
            Bajarme de la actividad
          </Button>
        )
      ) : null}

      {canEdit ? (
        <Link
          to={`/activities/${externalId}/edit`}
          className="inline-flex h-10 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200"
        >
          <Pencil className="mr-2 h-4 w-4 text-slate-600" />
          Editar actividad
        </Link>
      ) : null}

      {isOrganizer && status !== 'CANCELADA' ? (
        <Button
          type="button"
          variant="destructive"
          disabled={busy}
          className="h-10 rounded-xl font-semibold shadow-xs hover:bg-destructive/90 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.98]"
          onClick={() => {
            onCancel()
          }}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Cancelar actividad
        </Button>
      ) : null}

      {!isAuthenticated ? (
        <p className="text-xs font-medium text-slate-600">
          <Link
            to={`/login?redirect=${encodeURIComponent(`/activities/${externalId}`)}`}
            className="font-bold text-primary hover:underline"
          >
            Iniciá sesión
          </Link>{' '}
          para sumarte.
        </p>
      ) : null}

      {displayedError ? (
        <p className="text-xs font-semibold text-destructive" role="alert">
          {displayedError}
        </p>
      ) : null}
    </div>
  )
}
