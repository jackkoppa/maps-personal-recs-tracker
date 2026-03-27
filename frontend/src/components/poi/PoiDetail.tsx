import { useState } from 'react'
import type { POI, Status } from '../../types'
import { useUpdatePoi } from '../../hooks/usePois'

interface PoiDetailProps {
  poi: POI
  onClose: () => void
}

export function PoiDetail({ poi, onClose }: PoiDetailProps) {
  const updatePoi = useUpdatePoi()
  const [status, setStatus] = useState<Status>(poi.status)
  const [score, setScore] = useState<string>(poi.score?.toString() ?? '')
  const [details, setDetails] = useState(poi.details)

  const handleSave = () => {
    updatePoi.mutate(
      {
        id: poi.id,
        poi: {
          googlePlaceId: poi.googlePlaceId,
          name: poi.name,
          address: poi.address,
          lat: poi.lat,
          lng: poi.lng,
          status,
          score: score ? parseInt(score, 10) : null,
          details,
        },
      },
      { onSuccess: onClose },
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold">{poi.name}</h2>
        <p className="text-sm text-gray-500">{poi.address}</p>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="recommended">Recommended</option>
            <option value="want-to-go">Want to Go</option>
            <option value="visited">Visited</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Score (0-10)
          </label>
          <input
            type="number"
            min="0"
            max="10"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="Optional"
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Details</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Notes about this restaurant..."
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={updatePoi.isPending}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {updatePoi.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
