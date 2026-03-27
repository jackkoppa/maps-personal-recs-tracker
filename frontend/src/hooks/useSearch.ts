import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

export function usePlacesSearch(query: string) {
  return useQuery({
    queryKey: ['places-search', query],
    queryFn: () => api.search.places(query),
    enabled: query.length >= 3,
    staleTime: 60_000,
  })
}
