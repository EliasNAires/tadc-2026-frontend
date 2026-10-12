import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { assignUserRole, getAdminStatistics, listAdminUsers } from '@/lib/api'
import { queryKeys, type AdminUsersParams } from '@/lib/queryKeys'
import type { Role } from '@/lib/types'

export function useAdminStatistics() {
  return useQuery({
    queryKey: queryKeys.adminStatistics,
    queryFn: getAdminStatistics,
  })
}

export function useAdminUsers(params: AdminUsersParams) {
  return useQuery({
    queryKey: queryKeys.adminUsers(params),
    queryFn: () => listAdminUsers(params),
    placeholderData: keepPreviousData,
  })
}

export function useAssignUserRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => assignUserRole(id, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminUsersAll }),
  })
}
