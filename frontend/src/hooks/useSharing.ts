import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'

export function useSharing() {
  return useQuery({
    queryKey: ['sharing'],
    queryFn: () => api.sharing.list(),
  })
}

export function useAddShare() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (targetUserId: string) => api.sharing.add(targetUserId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sharing'] }),
  })
}

export function useRemoveShare() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => api.sharing.remove(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sharing'] }),
  })
}

export function useUserSearch(email: string) {
  return useQuery({
    queryKey: ['user-search', email],
    queryFn: () => api.users.search(email),
    enabled: email.length >= 3,
    staleTime: 30_000,
  })
}
