import { useState } from 'react'
import type { PlaceSearchResult, Status } from '../../types'
import { useCreatePoi } from '../../hooks/usePois'

interface AddPoiDialogProps {
  place: PlaceSearchResult
  onClose: () => void
}

export function AddPoiDialog({ place, onClose }: AddPoiDialogProps) {
  const createPoi = useCreatePoi()
  const [status, setStatus] = useState<Status>('recommended')
  const [score, setScore] = useState<string>('')
  const [details, setDetails] = useState('')

  const handleSave = () => {
    createPoi.mutate(
      {
        googlePlaceId: place.id,
        name: place.displayName.text,
        address: place.formattedAddress,
        lat: place.location.latitude,
        lng: place.location.longitude,
        status,
        score: score ? parseInt(score, 10) : null,
        details,
      },
      { onSuccess: onClose },
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold">{place.displayName.text}</h2>
        <p className="text-sm text-gray-500">{place.formattedAddress}</p>
        {place.rating && (
          <p className="text-sm text-gray-500">Google rating: {place.rating}</p>
        )}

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
            disabled={createPoi.isPending}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {createPoi.isPending ? 'Adding...' : 'Add Restaurant'}
          </button>
        </div>
      </div>
    </div>
  )
}
