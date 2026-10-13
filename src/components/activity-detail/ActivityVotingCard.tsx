import { Link } from 'react-router-dom'
import { ManualOptionForm } from '@/components/ManualOptionForm'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime } from '@/lib/datetime'
import type { ActivityDetail, OpenVoting } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Vote } from 'lucide-react'

interface ActivityVotingCardProps {
  openVoting: OpenVoting
  activity: ActivityDetail
  isOrganizer: boolean
  onAddManualOption: (date: string) => Promise<void>
}

export function ActivityVotingCard({
  openVoting,
  activity,
  isOrganizer,
  onAddManualOption,
}: ActivityVotingCardProps) {
  return (
    <Card className="rounded-2xl border-amber-300 bg-amber-50/70 shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
            <Vote className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-base font-bold text-amber-950">Votación Abierta</CardTitle>
            <CardDescription className="text-xs font-medium text-amber-900">
              El clima actual no es favorable — votá alternativas
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs font-semibold text-amber-950">
          Podés emitir tu voto hasta el{' '}
          <strong className="font-extrabold">{formatDateTime(openVoting.closesAt)}</strong>.
        </p>

        <div>
          <Link
            to={`/votings/${openVoting.externalId}`}
            className={cn(
              buttonVariants({ variant: 'default' }),
              'w-full text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs',
            )}
          >
            Ver alternativas y votar
          </Link>
        </div>

        {isOrganizer ? <ManualOptionForm activity={activity} onAdd={onAddManualOption} /> : null}
      </CardContent>
    </Card>
  )
}
