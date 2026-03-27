import { useAuth } from '../../auth/AuthContext'

export function Header() {
  const { user, signOut } = useAuth()

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-white">
      <h1 className="text-lg font-semibold">Recs Tracker</h1>
      <div className="flex items-center gap-3">
        {user && (
          <>
            <img
              src={user.pictureUrl}
              alt={user.displayName}
              className="w-8 h-8 rounded-full"
              referrerPolicy="no-referrer"
            />
            <span className="text-sm text-gray-600 hidden sm:inline">{user.displayName}</span>
            <button
              onClick={signOut}
              className="text-sm text-gray-500 hover:text-gray-700 ml-2"
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  )
}
