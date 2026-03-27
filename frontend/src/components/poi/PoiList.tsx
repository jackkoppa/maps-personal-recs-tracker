import { useState } from 'react'
import type { POI } from '../../types'
import { useDeletePoi } from '../../hooks/usePois'
import { PoiCard } from './PoiCard'
import { PoiDetail } from './PoiDetail'

interface PoiListProps {
  pois: POI[]
  isLoading: boolean
  totalCount: number
}

export function PoiList({ pois, isLoading, totalCount }: PoiListProps) {
  const deletePoi = useDeletePoi()
  const [editingPoi, setEditingPoi] = useState<POI | null>(null)

  if (isLoading) {
    return <p className="text-gray-500 text-center py-8">Loading...</p>
  }

  return (
    <div className="space-y-3">
      {pois.length === 0 ? (
        <p className="text-gray-400 text-center py-8">
          {totalCount === 0
            ? 'No restaurants yet. Search to add one!'
            : 'No restaurants match this filter.'}
        </p>
      ) : (
        pois.map((poi) => (
          <PoiCard
            key={poi.id}
            poi={poi}
            onEdit={setEditingPoi}
            onDelete={(id) => {
              if (confirm('Delete this restaurant?')) {
                deletePoi.mutate(id)
              }
            }}
          />
        ))
      )}

      {editingPoi && (
        <PoiDetail poi={editingPoi} onClose={() => setEditingPoi(null)} />
      )}
    </div>
  )
}
