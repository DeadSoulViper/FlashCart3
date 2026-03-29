import { useState } from 'react'
import { ShieldCheck, Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import AuthForm from '../components/auth/AuthForm'
import { useAuth } from '../hooks/useAuth'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const { signIn, signUp, requestPasswordReset } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(payload) {
    if (mode === 'signup') {
      await signUp(payload)
      toast.success('Account created. Check your inbox to confirm your email if required.')
    } else {
      await signIn(payload)
      toast.success('Welcome back to FlashCart')
      navigate('/app')
    }
  }

  async function handleForgotPassword() {
    const email = window.prompt('Enter your FlashCart email address')
    if (!email) return
    await requestPasswordReset(email)
    toast.success('Password reset link sent')
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(6,182,212,0.22),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.18),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a_35%,_#111827)] text-white">
      <div className="mx-auto grid min-h-screen max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_480px] lg:px-6">
        <div className="flex flex-col justify-between rounded-[2.5rem] border border-white/10 bg-slate-950/60 p-8 backdrop-blur">
          <div>
            <Link to="/" className="text-sm text-cyan-200">
              Back to overview
            </Link>
            <p className="mt-10 text-xs uppercase tracking-[0.35em] text-cyan-300">Retail OS</p>
            <h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">Production-grade checkout for shoppers, staff, and store admins.</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-300">
              Supabase Auth, Realtime carts, protected routes, wallet logic, verification workflows, and analytics are all built into the same React application.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
              <Sparkles className="text-cyan-300" />
              <p className="mt-4 font-medium text-white">Instant onboarding</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">Profiles store phone numbers, roles, and shopper metadata beyond core auth.</p>
            </div>
            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
              <ShieldCheck className="text-emerald-300" />
              <p className="mt-4 font-medium text-white">Protected by RLS</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">Policies isolate shopper data while opening admin and staff access only where needed.</p>
            </div>
          </div>
        </div>

        <div className="rounded-[2.5rem] border border-white/10 bg-slate-950/75 p-8 backdrop-blur">
          <div className="flex rounded-full border border-white/10 bg-white/5 p-1">
            {['login', 'signup'].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`flex-1 rounded-full px-4 py-3 text-sm font-medium transition ${
                  mode === value ? 'bg-cyan-400/15 text-cyan-100' : 'text-slate-300'
                }`}
              >
                {value === 'login' ? 'Login' : 'Create account'}
              </button>
            ))}
          </div>

          <div className="mt-8">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">{mode === 'signup' ? 'New shopper setup' : 'Welcome back'}</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">
              {mode === 'signup' ? 'Start your smart checkout account' : 'Login to continue shopping'}
            </h2>
          </div>

          <div className="mt-8">
            <AuthForm mode={mode} onSubmit={handleSubmit} onForgotPassword={handleForgotPassword} />
            <div className="mt-4 text-center">
              <Link to="/admin-login" className="text-sm text-cyan-300">
                Need enterprise controls? Login as admin
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
