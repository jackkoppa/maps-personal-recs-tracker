import { useState } from 'react'
import { Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps'
import type { POI } from '../../types'

const STATUS_COLORS: Record<string, string> = {
  'recommended': '#EAB308',
  'want-to-go': '#3B82F6',
  'visited': '#22C55E',
}

interface PoiMapProps {
  pois: POI[]
}

export function PoiMap({ pois }: PoiMapProps) {
  const [selectedPoi, setSelectedPoi] = useState<POI | null>(null)

  // Default center to first POI or a central US location
  const center = pois.length > 0
    ? { lat: pois[0].lat, lng: pois[0].lng }
    : { lat: 39.8283, lng: -98.5795 }

  return (
    <div className="h-[500px] rounded-lg overflow-hidden border border-gray-200">
      <Map
        defaultCenter={center}
        defaultZoom={pois.length > 0 ? 12 : 4}
        mapId="recs-tracker-map"
        gestureHandling="greedy"
      >
        {pois.map((poi) => (
          <AdvancedMarker
            key={poi.id}
            position={{ lat: poi.lat, lng: poi.lng }}
            onClick={() => setSelectedPoi(poi)}
          >
            <div
              className="w-4 h-4 rounded-full border-2 border-white shadow-md"
              style={{ backgroundColor: STATUS_COLORS[poi.status] || '#6B7280' }}
            />
          </AdvancedMarker>
        ))}

        {selectedPoi && (
          <InfoWindow
            position={{ lat: selectedPoi.lat, lng: selectedPoi.lng }}
            onCloseClick={() => setSelectedPoi(null)}
          >
            <div className="p-1">
              <h3 className="font-medium text-sm">{selectedPoi.name}</h3>
              <p className="text-xs text-gray-500">{selectedPoi.status}</p>
              {selectedPoi.score !== null && selectedPoi.score !== undefined && (
                <p className="text-xs">Score: {selectedPoi.score}/10</p>
              )}
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  )
}
