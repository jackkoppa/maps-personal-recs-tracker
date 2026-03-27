const API_BASE = '/api'

let authToken: string | null = null

export function setAuthToken(token: string | null) {
  authToken = token
  if (token) {
    localStorage.setItem('auth_token', token)
  } else {
    localStorage.removeItem('auth_token')
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem('auth_token')
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}

export const api = {
  auth: {
    verify: (idToken: string) =>
      request<{ token: string; user: import('../types').User }>('/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      }),
  },

  pois: {
    list: () => request<{ pois: import('../types').POI[] }>('/pois'),
    create: (poi: import('../types').CreatePOIRequest) =>
      request<{ poi: import('../types').POI }>('/pois', {
        method: 'POST',
        body: JSON.stringify(poi),
      }),
    update: (id: string, poi: Partial<import('../types').CreatePOIRequest>) =>
      request<{ poi: import('../types').POI }>(`/pois/${id}`, {
        method: 'PUT',
        body: JSON.stringify(poi),
      }),
    delete: (id: string) =>
      request<void>(`/pois/${id}`, { method: 'DELETE' }),
  },

  search: {
    places: (query: string, location?: string) => {
      const params = new URLSearchParams({ query })
      if (location) params.set('location', location)
      return request<{ places: import('../types').PlaceSearchResult[] }>(`/search?${params}`)
    },
  },

  users: {
    search: (email: string) =>
      request<{ users: import('../types').User[] }>(`/users/search?email=${encodeURIComponent(email)}`),
  },

  sharing: {
    list: () =>
      request<{ sharedWith: import('../types').User[]; sharedBy: import('../types').User[] }>('/sharing'),
    add: (targetUserId: string) =>
      request<void>('/sharing', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      }),
    remove: (userId: string) =>
      request<void>(`/sharing/${userId}`, { method: 'DELETE' }),
    listPois: (userId: string) =>
      request<{ pois: import('../types').POI[] }>(`/sharing/${userId}/pois`),
  },
}
