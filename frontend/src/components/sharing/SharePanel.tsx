import { useState } from 'react'
import { useSharing, useRemoveShare } from '../../hooks/useSharing'
import { useSharedPois } from '../../hooks/usePois'
import { UserSearch } from './UserSearch'
import type { User } from '../../types'

function SharedUserPois({ user }: { user: User }) {
  const [expanded, setExpanded] = useState(false)
  const { data: pois = [] } = useSharedPois(expanded ? user.googleId : '')

  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-3 hover:bg-gray-50"
      >
        <div className="flex items-center gap-2">
          <img
            src={user.pictureUrl}
            alt={user.displayName}
            className="w-6 h-6 rounded-full"
            referrerPolicy="no-referrer"
          />
          <span className="text-sm font-medium">{user.displayName}</span>
        </div>
        <span className="text-xs text-gray-400">{expanded ? 'Hide' : 'Show'}</span>
      </button>
      {expanded && (
        <div className="px-3 pb-3 space-y-1">
          {pois.length === 0 ? (
            <p className="text-xs text-gray-400">No restaurants yet</p>
          ) : (
            pois.map((poi) => (
              <div key={poi.id} className="text-sm py-1 flex justify-between">
                <span>{poi.name}</span>
                <span className="text-xs text-gray-400">{poi.status}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export function SharePanel() {
  const { data, isLoading } = useSharing()
  const removeShare = useRemoveShare()

  if (isLoading) return <p className="text-gray-500">Loading...</p>

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-3">Share Your Recs</h2>
        <UserSearch />
      </div>

      {data?.sharedWith && data.sharedWith.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-600 mb-2">Sharing with</h3>
          <div className="bg-white rounded-lg border border-gray-200">
            {data.sharedWith.map((user) => (
              <div key={user.googleId} className="flex items-center justify-between p-3 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <img src={user.pictureUrl} alt="" className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
                  <span className="text-sm">{user.displayName}</span>
                </div>
                <button
                  onClick={() => removeShare.mutate(user.googleId)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {data?.sharedBy && data.sharedBy.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-600 mb-2">Shared by others</h3>
          <div className="bg-white rounded-lg border border-gray-200">
            {data.sharedBy.map((user) => (
              <SharedUserPois key={user.googleId} user={user} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
