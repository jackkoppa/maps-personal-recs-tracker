export type Status = 'recommended' | 'want-to-go' | 'visited'

export interface User {
  googleId: string
  email: string
  displayName: string
  pictureUrl: string
  createdAt: string
}

export interface POI {
  id: string
  userId: string
  googlePlaceId: string
  name: string
  address: string
  lat: number
  lng: number
  status: Status
  score: number | null
  details: string
  createdAt: string
  updatedAt: string
}

export interface CreatePOIRequest {
  googlePlaceId: string
  name: string
  address: string
  lat: number
  lng: number
  status: Status
  score: number | null
  details: string
}

export interface PlaceSearchResult {
  id: string
  displayName: { text: string }
  formattedAddress: string
  location: { latitude: number; longitude: number }
  types: string[]
  rating?: number
  priceLevel?: string
}
