import type { Status } from '../../types'

const FILTERS: { label: string; value: Status | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Recommended', value: 'recommended' },
  { label: 'Want to Go', value: 'want-to-go' },
  { label: 'Visited', value: 'visited' },
]

interface PoiFiltersProps {
  active: Status | 'all'
  onChange: (filter: Status | 'all') => void
}

export function PoiFilters({ active, onChange }: PoiFiltersProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {FILTERS.map((f) => (
        <button
          key={f.value}
          onClick={() => onChange(f.value)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            active === f.value
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}
