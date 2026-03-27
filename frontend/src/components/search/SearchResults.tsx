import { useEffect, useRef } from 'react'
import type { PlaceSearchResult } from '../../types'

interface SearchResultsProps {
  places: PlaceSearchResult[]
  isLoading: boolean
  onSelect: (place: PlaceSearchResult) => void
  onClose: () => void
}

export function SearchResults({ places, isLoading, onSelect, onClose }: SearchResultsProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg border border-gray-200 shadow-lg z-40 max-h-80 overflow-y-auto"
    >
      {isLoading ? (
        <p className="p-4 text-sm text-gray-500 text-center">Searching...</p>
      ) : places.length === 0 ? (
        <p className="p-4 text-sm text-gray-400 text-center">No results found</p>
      ) : (
        places.map((place) => (
          <button
            key={place.id}
            onClick={() => onSelect(place)}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
          >
            <p className="text-sm font-medium text-gray-900">{place.displayName.text}</p>
            <p className="text-xs text-gray-500">{place.formattedAddress}</p>
            {place.rating && (
              <span className="text-xs text-gray-400">Rating: {place.rating}</span>
            )}
          </button>
        ))
      )}
    </div>
  )
}
