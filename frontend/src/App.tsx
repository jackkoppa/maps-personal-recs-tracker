import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { APIProvider } from '@vis.gl/react-google-maps'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { AppShell } from './components/layout/AppShell'
import { PoiList } from './components/poi/PoiList'
import { PoiMap } from './components/poi/PoiMap'
import { SearchBar } from './components/search/SearchBar'
import { AddPoiDialog } from './components/poi/AddPoiDialog'
import { SharePanel } from './components/sharing/SharePanel'
import { usePois } from './hooks/usePois'
import type { PlaceSearchResult, Status } from './types'
import { PoiFilters } from './components/poi/PoiFilters'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''

function MainView() {
  const { data: pois = [], isLoading } = usePois()
  const [view, setView] = useState<'list' | 'map'>('list')
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(null)
  const [filter, setFilter] = useState<Status | 'all'>('all')

  const filtered = filter === 'all' ? pois : pois.filter((p) => p.status === filter)

  return (
    <div className="space-y-4">
      <SearchBar onSelectPlace={setSelectedPlace} />

      <div className="flex items-center justify-between">
        <PoiFilters active={filter} onChange={setFilter} />
        <div className="flex gap-2">
          <button
            onClick={() => setView('list')}
            className={`px-3 py-1 text-sm rounded ${view === 'list' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            List
          </button>
          <button
            onClick={() => setView('map')}
            className={`px-3 py-1 text-sm rounded ${view === 'map' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            Map
          </button>
        </div>
      </div>

      {view === 'list' ? (
        <PoiList pois={filtered} isLoading={isLoading} totalCount={pois.length} />
      ) : (
        <PoiMap pois={filtered} />
      )}

      {selectedPlace && (
        <AddPoiDialog
          place={selectedPlace}
          onClose={() => setSelectedPlace(null)}
        />
      )}
    </div>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
          <BrowserRouter>
            <AppShell>
              <nav className="flex gap-4 mb-6">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `text-sm font-medium ${isActive ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'} pb-1`
                  }
                >
                  My Restaurants
                </NavLink>
                <NavLink
                  to="/sharing"
                  className={({ isActive }) =>
                    `text-sm font-medium ${isActive ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'} pb-1`
                  }
                >
                  Sharing
                </NavLink>
              </nav>

              <Routes>
                <Route path="/" element={<MainView />} />
                <Route path="/sharing" element={<SharePanel />} />
              </Routes>
            </AppShell>
          </BrowserRouter>
        </APIProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
