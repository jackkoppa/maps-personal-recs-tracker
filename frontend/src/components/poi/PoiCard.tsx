import type { POI } from '../../types'

const STATUS_COLORS: Record<string, string> = {
  'recommended': 'bg-yellow-100 text-yellow-800',
  'want-to-go': 'bg-blue-100 text-blue-800',
  'visited': 'bg-green-100 text-green-800',
}

interface PoiCardProps {
  poi: POI
  onEdit: (poi: POI) => void
  onDelete: (id: string) => void
}

export function PoiCard({ poi, onEdit, onDelete }: PoiCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 truncate">{poi.name}</h3>
          <p className="text-sm text-gray-500 truncate">{poi.address}</p>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_COLORS[poi.status] || ''}`}>
          {poi.status}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {poi.score !== null && poi.score !== undefined && (
            <span className="text-sm font-medium text-gray-700">
              Score: {poi.score}/10
            </span>
          )}
          {poi.details && (
            <span className="text-sm text-gray-400 truncate max-w-[200px]">
              {poi.details}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(poi)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(poi.id)}
            className="text-sm text-red-500 hover:text-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}
