import { useEffect, useRef } from 'react'
import {
  hashKey,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import {
  addReschedulingOption,
  cancelActivity,
  createActivity,
  getActivity,
  getActivityWeather,
  getJoinPreview,
  getMyActivities,
  getOpenVoting,
  joinActivity,
  leaveActivity,
  searchActivities,
  updateActivity,
} from '@/lib/api'
import { queryKeys, type ActivitySearchParams, type MyActivitiesRole } from '@/lib/queryKeys'
import type { CreateActivityBody } from '@/lib/types'

import { traceActivitySearch, traceCachedActivitySearch } from '@/lib/activitySearchTelemetry'

export function useSearchActivities(params: ActivitySearchParams) {
  const cache = useQueryClient().getQueryCache()
  const queryKey = queryKeys.searchActivities(params)
  const selectedKey = useRef<string | undefined>(undefined)
  useEffect(() => {
    const hash = hashKey(queryKey)
    if (selectedKey.current === hash) return
    selectedKey.current = hash
    const query = cache.find({ queryKey, exact: true })
    if (query?.state.status === 'success' && query.state.fetchStatus === 'idle') {
      traceCachedActivitySearch()
    }
  }, [cache, queryKey])
  return useQuery({
    queryKey,
    // La señal permite que React Query aborte la búsqueda que quedó sin uso al cambiar de filtro.
    queryFn: ({ signal }) =>
      traceActivitySearch(cache, queryKey, (headers) => searchActivities(params, headers, signal)),
    placeholderData: keepPreviousData,
  })
}

type ActivityQueryOptions = {
  staleTime?: number
  refetchOnWindowFocus?: boolean
  refetchOnMount?: boolean | 'always'
}

export function useActivity(
  externalId: string | undefined,
  options: ActivityQueryOptions & { enabled?: boolean } = {},
) {
  const { enabled = true, ...rest } = options
  return useQuery({
    queryKey: queryKeys.activity(externalId ?? ''),
    queryFn: () => getActivity(externalId!),
    enabled: Boolean(externalId) && enabled,
    ...rest,
  })
}

export function useActivityWeather(externalId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.activityWeather(externalId),
    queryFn: () => getActivityWeather(externalId),
    enabled,
    // El backend ya cachea el pronóstico 1 h (ADR-020).
    staleTime: 10 * 60_000,
  })
}

export function useOpenVoting(externalId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.openVoting(externalId),
    queryFn: () => getOpenVoting(externalId),
    enabled,
  })
}

export function useJoinPreview(externalId: string) {
  return useQuery({
    queryKey: queryKeys.joinPreview(externalId),
    queryFn: () => getJoinPreview(externalId),
    enabled: Boolean(externalId),
  })
}

export function useMyActivities(role: MyActivitiesRole) {
  return useQuery({
    queryKey: queryKeys.myActivities(role),
    queryFn: () => getMyActivities(role),
  })
}

function invalidateAfterParticipation(queryClient: QueryClient, externalId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.activity(externalId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.activitySearch }),
    queryClient.invalidateQueries({ queryKey: queryKeys.myActivitiesAll }),
  ])
}

/**
 * `ALREADY_PARTICIPATING` y `PARTICIPATION_NOT_FOUND` se tratan como éxito, así que el
 * detalle se invalida también ante error (`onSettled`).
 */
export function useJoinActivity(externalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => joinActivity(externalId),
    onSettled: () => invalidateAfterParticipation(queryClient, externalId),
  })
}

export function useLeaveActivity(externalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => leaveActivity(externalId),
    onSettled: () => invalidateAfterParticipation(queryClient, externalId),
  })
}

export function useCancelActivity(externalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => cancelActivity(externalId),
    onSuccess: () => invalidateAfterParticipation(queryClient, externalId),
  })
}

export function useAddReschedulingOption(externalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (proposedAt: string) => addReschedulingOption(externalId, proposedAt),
    onSuccess: (res) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.openVoting(externalId) }),
        // Refresca la lista de alternativas de VotingPage
        queryClient.invalidateQueries({ queryKey: queryKeys.voting(res.votingExternalId) }),
      ]),
  })
}

export function useSaveActivity(externalId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateActivityBody) =>
      externalId ? updateActivity(externalId, body) : createActivity(body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.activities }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myActivitiesAll }),
      ]),
  })
}
