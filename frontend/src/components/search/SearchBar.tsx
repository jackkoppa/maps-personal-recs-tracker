import { useState, useEffect } from 'react'
import { usePlacesSearch } from '../../hooks/useSearch'
import { SearchResults } from './SearchResults'
import type { PlaceSearchResult } from '../../types'

interface SearchBarProps {
  onSelectPlace: (place: PlaceSearchResult) => void
}

export function SearchBar({ onSelectPlace }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [showResults, setShowResults] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(timer)
  }, [query])

  const { data, isLoading } = usePlacesSearch(debouncedQuery)

  const handleSelect = (place: PlaceSearchResult) => {
    onSelectPlace(place)
    setQuery('')
    setShowResults(false)
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setShowResults(true)
        }}
        onFocus={() => setShowResults(true)}
        placeholder="Search for a restaurant..."
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />

      {showResults && debouncedQuery.length >= 3 && (
        <SearchResults
          places={data?.places ?? []}
          isLoading={isLoading}
          onSelect={handleSelect}
          onClose={() => setShowResults(false)}
        />
      )}
    </div>
  )
}
