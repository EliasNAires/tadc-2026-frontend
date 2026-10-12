import { useState } from 'react'
import {
  useActivity,
  useActivityWeather,
  useAddReschedulingOption,
  useCancelActivity,
  useJoinActivity,
  useLeaveActivity,
  useOpenVoting,
} from '@/hooks/queries/activities'
import { getApiErrorCode, getApiErrorMessage } from '@/lib/api'
import { localDateTimeToIso } from '@/lib/datetime'

export function useActivityDetail(externalId: string) {
  const [actionError, setActionError] = useState<string | null>(null)

  const activityQuery = useActivity(externalId)
  const activity = activityQuery.data ?? null
  const weatherQuery = useActivityWeather(externalId, Boolean(activity))
  const openVotingQuery = useOpenVoting(externalId, Boolean(activity))

  const joinMutation = useJoinActivity(externalId)
  const leaveMutation = useLeaveActivity(externalId)
  const cancelMutation = useCancelActivity(externalId)
  const addOptionMutation = useAddReschedulingOption(externalId)

  async function handleJoin() {
    setActionError(null)
    try {
      await joinMutation.mutateAsync()
    } catch (err) {
      if (getApiErrorCode(err) !== 'ALREADY_PARTICIPATING') {
        setActionError(getApiErrorMessage(err, 'No se pudo sumar'))
      }
    }
  }

  async function handleLeave() {
    setActionError(null)
    try {
      await leaveMutation.mutateAsync()
    } catch (err) {
      if (getApiErrorCode(err) !== 'PARTICIPATION_NOT_FOUND') {
        setActionError(getApiErrorMessage(err, 'No se pudo bajar'))
      }
    }
  }

  async function handleCancel() {
    if (!window.confirm('¿Cancelar esta actividad?')) return
    setActionError(null)
    try {
      await cancelMutation.mutateAsync()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'No se pudo cancelar'))
    }
  }

  async function handleAddManualOption(dateLocalString: string) {
    try {
      await addOptionMutation.mutateAsync(localDateTimeToIso(dateLocalString))
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'No se pudo agregar la alternativa'))
    }
  }

  return {
    activity,
    weather: weatherQuery.data ?? null,
    weatherError: weatherQuery.error
      ? getApiErrorMessage(weatherQuery.error, 'Pronóstico no disponible')
      : null,
    openVoting: openVotingQuery.data ?? null,
    loading: activityQuery.isPending,
    refreshing: activityQuery.isFetching && !activityQuery.isPending,
    error:
      activityQuery.error && !activity
        ? getApiErrorMessage(activityQuery.error, 'No se pudo cargar la actividad')
        : null,
    actionError,
    busy: joinMutation.isPending || leaveMutation.isPending || cancelMutation.isPending,
    isParticipant: Boolean(activity?.currentUserParticipant),
    handleJoin,
    handleLeave,
    handleCancel,
    handleAddManualOption,
  }
}
