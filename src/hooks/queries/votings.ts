import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { castVote, getVotingDetail, getVotingResults } from '@/lib/api'
import { queryKeys } from '@/lib/queryKeys'

export function useVotingDetail(externalId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.voting(externalId ?? ''),
    queryFn: () => getVotingDetail(externalId!),
    enabled: Boolean(externalId),
  })
}

export function useVotingResults(externalId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.votingResults(externalId ?? ''),
    queryFn: () => getVotingResults(externalId!),
    enabled: Boolean(externalId) && enabled,
  })
}

export function useCastVote(externalId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (optionExternalId: string) => castVote(externalId!, optionExternalId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.voting(externalId ?? '') }),
  })
}
