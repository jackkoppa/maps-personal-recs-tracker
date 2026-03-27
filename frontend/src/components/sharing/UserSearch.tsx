import { useState } from 'react'
import { useUserSearch } from '../../hooks/useSharing'
import { useAddShare } from '../../hooks/useSharing'

export function UserSearch() {
  const [email, setEmail] = useState('')
  const { data, isLoading } = useUserSearch(email)
  const addShare = useAddShare()

  const handleAdd = (userId: string) => {
    addShare.mutate(userId, {
      onSuccess: () => setEmail(''),
    })
  }

  return (
    <div className="space-y-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Search by email to share..."
        className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      {email.length >= 3 && (
        <div className="bg-white rounded-lg border border-gray-200">
          {isLoading ? (
            <p className="p-3 text-sm text-gray-500">Searching...</p>
          ) : data?.users.length === 0 ? (
            <p className="p-3 text-sm text-gray-400">No user found</p>
          ) : (
            data?.users.map((user) => (
              <div key={user.googleId} className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium">{user.displayName}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <button
                  onClick={() => handleAdd(user.googleId)}
                  disabled={addShare.isPending}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  Share
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
