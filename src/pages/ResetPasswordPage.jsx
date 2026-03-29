import { useState } from 'react'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function ResetPasswordPage() {
  const { user, requestPasswordReset, updatePassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)

  async function handleRequest(event) {
    event.preventDefault()
    setPending(true)
    try {
      await requestPasswordReset(email)
      toast.success('Password reset email sent')
    } finally {
      setPending(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    setPending(true)
    try {
      await updatePassword(password)
      toast.success('Password updated successfully')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,_#020617,_#0f172a_35%,_#111827)] px-4 py-10 text-white">
      <div className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-slate-950/75 p-8 backdrop-blur">
        <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">Password reset</p>
        <h1 className="mt-3 text-3xl font-semibold">{user ? 'Set your new password' : 'Send a recovery link'}</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          {user
            ? 'You arrived from a valid recovery link. Choose a strong new password to finish the reset.'
            : 'Enter your email address and FlashCart will send you a secure recovery link.'}
        </p>

        <form onSubmit={user ? handleUpdate : handleRequest} className="mt-8 space-y-4">
          {!user ? (
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="auth-input" placeholder="name@flashcart.ai" />
          ) : (
            <input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="auth-input" placeholder="New password" />
          )}
          <button type="submit" disabled={pending} className="primary-button w-full">
            <span>{pending ? 'Processing...' : user ? 'Update password' : 'Send reset email'}</span>
          </button>
        </form>

        <Link to="/auth" className="mt-6 inline-flex text-sm text-cyan-300">
          Return to login
        </Link>
      </div>
    </div>
  )
}
