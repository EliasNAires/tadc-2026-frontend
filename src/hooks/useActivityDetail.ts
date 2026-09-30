import { useEffect, useState } from 'react'
import {
  addReschedulingOption,
  cancelActivity,
  getActivity,
  getActivityWeather,
  getApiErrorCode,
  getApiErrorMessage,
  getOpenVoting,
  joinActivity,
  leaveActivity,
} from '@/lib/api'
import { localDateTimeToIso } from '@/lib/datetime'
import type { ActivityDetail, OpenVoting, WeatherForecast } from '@/lib/types'

export function useActivityDetail(externalId: string, currentUserId?: string) {
  const [activity, setActivity] = useState<ActivityDetail | null>(null)
  const [weather, setWeather] = useState<WeatherForecast | null>(null)
  const [weatherError, setWeatherError] = useState<string | null>(null)
  const [openVoting, setOpenVoting] = useState<OpenVoting | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isParticipant, setIsParticipant] = useState(false)

  async function loadOpenVotingData() {
    if (!externalId) return
    try {
      setOpenVoting(await getOpenVoting(externalId))
    } catch {
      setOpenVoting(null)
    }
  }

  async function loadAll() {
    if (!externalId) return
    setLoading(true)
    setError(null)

    try {
      const detail = await getActivity(externalId)
      setActivity(detail)
      setIsParticipant(Boolean(detail.currentUserParticipant))
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo cargar la actividad'))
      setActivity(null)
    } finally {
      setLoading(false)
    }

    try {
      const forecast = await getActivityWeather(externalId)
      setWeather(forecast)
      setWeatherError(null)
    } catch (err) {
      setWeather(null)
      setWeatherError(getApiErrorMessage(err, 'Pronóstico no disponible'))
    }

    await loadOpenVotingData()
  }

  useEffect(() => {
    let cancelled = false
    async function init() {
      if (!externalId) return
      setLoading(true)
      setError(null)
      try {
        const detail = await getActivity(externalId)
        if (cancelled) return
        setActivity(detail)
        setIsParticipant(Boolean(detail.currentUserParticipant))
      } catch (err) {
        if (cancelled) return
        setError(getApiErrorMessage(err, 'No se pudo cargar la actividad'))
        setActivity(null)
      } finally {
        if (!cancelled) setLoading(false)
      }

      try {
        const forecast = await getActivityWeather(externalId)
        if (cancelled) return
        setWeather(forecast)
        setWeatherError(null)
      } catch (err) {
        if (cancelled) return
        setWeather(null)
        setWeatherError(getApiErrorMessage(err, 'Pronóstico no disponible'))
      }

      try {
        const voting = await getOpenVoting(externalId)
        if (cancelled) return
        setOpenVoting(voting)
      } catch {
        if (cancelled) return
        setOpenVoting(null)
      }
    }

    init()
    return () => {
      cancelled = true
    }
  }, [externalId, currentUserId])

  async function handleJoin() {
    setActionError(null)
    setBusy(true)
    try {
      await joinActivity(externalId)
      setIsParticipant(true)
      await loadAll()
    } catch (err) {
      if (getApiErrorCode(err) === 'ALREADY_PARTICIPATING') {
        setIsParticipant(true)
      } else {
        setActionError(getApiErrorMessage(err, 'No se pudo sumar'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleLeave() {
    setActionError(null)
    setBusy(true)
    try {
      await leaveActivity(externalId)
      setIsParticipant(false)
      await loadAll()
    } catch (err) {
      if (getApiErrorCode(err) === 'PARTICIPATION_NOT_FOUND') {
        setIsParticipant(false)
      } else {
        setActionError(getApiErrorMessage(err, 'No se pudo bajar'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    if (!window.confirm('¿Cancelar esta actividad?')) return
    setActionError(null)
    setBusy(true)
    try {
      await cancelActivity(externalId)
      await loadAll()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'No se pudo cancelar'))
    } finally {
      setBusy(false)
    }
  }

  async function handleAddManualOption(dateLocalString: string) {
    try {
      await addReschedulingOption(externalId, localDateTimeToIso(dateLocalString))
      await loadOpenVotingData()
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'No se pudo agregar la alternativa'))
    }
  }

  return {
    activity,
    weather,
    weatherError,
    openVoting,
    loading,
    error,
    actionError,
    busy,
    isParticipant,
    handleJoin,
    handleLeave,
    handleCancel,
    handleAddManualOption,
    reload: loadAll,
  }
}
