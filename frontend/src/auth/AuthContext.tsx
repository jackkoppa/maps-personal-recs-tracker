import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from '@react-oauth/google'
import { api, setAuthToken, getStoredToken } from '../api/client'
import type { User } from '../types'

interface AuthState {
  user: User | null
  loading: boolean
  signOut: () => void
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  signOut: () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getStoredToken()
    if (token) {
      setAuthToken(token)
      // Validate token by making a request - if it fails, the token is expired
      api.pois.list()
        .then(() => {
          // Token is still valid - decode user info from JWT
          try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            setUser({
              googleId: payload.sub,
              email: payload.email,
              displayName: payload.name,
              pictureUrl: payload.picture,
              createdAt: '',
            })
          } catch {
            setAuthToken(null)
          }
        })
        .catch(() => {
          setAuthToken(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const handleGoogleSuccess = useCallback(async (response: CredentialResponse) => {
    if (!response.credential) return
    try {
      const result = await api.auth.verify(response.credential)
      setAuthToken(result.token)
      setUser(result.user)
    } catch (err) {
      console.error('Auth failed:', err)
    }
  }, [])

  const signOut = useCallback(() => {
    setAuthToken(null)
    setUser(null)
  }, [])

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500">VITE_GOOGLE_CLIENT_ID is not set</p>
      </div>
    )
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthContext.Provider value={{ user, loading, signOut }}>
        {loading ? (
          <div className="flex items-center justify-center h-screen">
            <p className="text-gray-500">Loading...</p>
          </div>
        ) : user ? (
          children
        ) : (
          <div className="flex flex-col items-center justify-center h-screen gap-4">
            <h1 className="text-2xl font-semibold">Recs Tracker</h1>
            <p className="text-gray-500">Sign in to track your restaurant recommendations</p>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => console.error('Google login failed')}
            />
          </div>
        )}
      </AuthContext.Provider>
    </GoogleOAuthProvider>
  )
}
