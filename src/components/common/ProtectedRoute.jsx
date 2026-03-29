import { Navigate } from 'react-router-dom'
import Loader from './Loader'
import { useAuth } from '../../hooks/useAuth'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, role, isSupabaseConfigured, bootError } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader label="Restoring your session" />
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-xl rounded-[2rem] border border-rose-400/20 bg-slate-950/80 p-8 text-white">
          <p className="text-xs uppercase tracking-[0.3em] text-rose-300">Session error</p>
          <h2 className="mt-3 text-2xl font-semibold">FlashCart could not restore your session</h2>
          <p className="mt-4 text-sm leading-7 text-slate-300">{bootError}</p>
          <p className="mt-4 text-sm leading-7 text-slate-400">
            Restart the dev server after updating `.env`, clear your browser storage for this site, and confirm the Supabase schema completed successfully.
          </p>
        </div>
      </div>
    )
  }

  if (!user && isSupabaseConfigured) {
    return <Navigate to="/auth" replace />
  }

  if (allowedRoles?.length && !allowedRoles.includes(role)) {
    return <Navigate to="/app" replace />
  }

  return children
}
