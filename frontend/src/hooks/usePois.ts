import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { CreatePOIRequest } from '../types'

export function usePois() {
  return useQuery({
    queryKey: ['pois'],
    queryFn: async () => {
      const result = await api.pois.list()
      return result.pois ?? []
    },
  })
}

export function useCreatePoi() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (poi: CreatePOIRequest) => api.pois.create(poi),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pois'] }),
  })
}

export function useUpdatePoi() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, poi }: { id: string; poi: Partial<CreatePOIRequest> }) =>
      api.pois.update(id, poi),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pois'] }),
  })
}

export function useDeletePoi() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.pois.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pois'] }),
  })
}

export function useSharedPois(userId: string) {
  return useQuery({
    queryKey: ['shared-pois', userId],
    queryFn: async () => {
      const result = await api.sharing.listPois(userId)
      return result.pois ?? []
    },
    enabled: !!userId,
  })
}
