import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'

const emptySignIn = { email: '', password: '' }
const emptySignUp = { fullName: '', phone: '', email: '', password: '' }

export default function AuthForm({ mode, onSubmit, onForgotPassword, submitLabel, forgotLabel = 'Forgot password?', descriptionTone = 'default' }) {
  const [form, setForm] = useState(mode === 'signup' ? emptySignUp : emptySignIn)
  const [pending, setPending] = useState(false)

  const isSignUp = mode === 'signup'
  const labelClass = descriptionTone === 'admin' ? 'text-cyan-200' : 'text-slate-300'

  async function handleSubmit(event) {
    event.preventDefault()
    setPending(true)
    try {
      await onSubmit(form)
      setForm(isSignUp ? emptySignUp : emptySignIn)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isSignUp ? (
        <>
          <label className="block space-y-2">
            <span className={`text-sm ${labelClass}`}>Full name</span>
            <input required value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} className="auth-input" placeholder="Aarav Sharma" />
          </label>
          <label className="block space-y-2">
            <span className={`text-sm ${labelClass}`}>Phone number</span>
            <input required value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} className="auth-input" placeholder="+91 98765 43210" />
          </label>
        </>
      ) : null}

      <label className="block space-y-2">
        <span className={`text-sm ${labelClass}`}>Email address</span>
        <input type="email" required value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="auth-input" placeholder="name@flashcart.ai" />
      </label>

      <label className="block space-y-2">
        <div className="flex items-center justify-between">
          <span className={`text-sm ${labelClass}`}>Password</span>
          {!isSignUp && onForgotPassword ? (
            <button type="button" className="text-xs text-cyan-300" onClick={onForgotPassword}>
              {forgotLabel}
            </button>
          ) : null}
        </div>
        <input type="password" required value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} className="auth-input" placeholder="Minimum 8 characters" />
      </label>

      <button type="submit" disabled={pending} className="primary-button w-full">
        {pending ? <LoaderCircle size={18} className="animate-spin" /> : null}
        <span>{submitLabel || (isSignUp ? 'Create account' : 'Login to FlashCart')}</span>
      </button>
    </form>
  )
}
