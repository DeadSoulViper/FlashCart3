import { LockKeyhole, ShieldCheck, UsersRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import AuthForm from '../components/auth/AuthForm'
import { useAuth } from '../hooks/useAuth'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { signInToRole, requestPasswordReset } = useAuth()

  async function handleSubmit(payload) {
    await signInToRole({
      email: payload.email,
      password: payload.password,
      requiredRole: 'admin',
    })
    toast.success('Admin access granted')
    navigate('/app/admin')
  }

  async function handleForgotPassword() {
    const email = window.prompt('Enter your admin email address')
    if (!email) return
    await requestPasswordReset(email)
    toast.success('Admin password reset link sent')
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.14),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.18),_transparent_25%),linear-gradient(180deg,_#020617,_#0b1220_35%,_#111827)] text-white">
      <div className="mx-auto grid min-h-screen max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_500px] lg:px-6">
        <div className="flex flex-col justify-between rounded-[2.5rem] border border-white/10 bg-slate-950/65 p-8 backdrop-blur">
          <div>
            <Link to="/" className="text-sm text-cyan-200">
              Back to FlashCart
            </Link>
            <p className="mt-10 text-xs uppercase tracking-[0.35em] text-cyan-300">Admin control</p>
            <h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">Enterprise controls for users, sessions, products, wallets, and fraud monitoring.</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-300">
              Only verified admin accounts can access this dashboard. Role checks run through Supabase Auth plus profile-based access control.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: UsersRound, title: 'User controls', text: 'Search, filter, block, and manage store staff.' },
              { icon: LockKeyhole, title: 'Protected access', text: 'Admin-only login with role-gated routes.' },
              { icon: ShieldCheck, title: 'Risk monitoring', text: 'Review suspicious sessions and verification flow.' },
            ].map((item) => (
              <div key={item.title} className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
                <item.icon className="text-cyan-300" />
                <p className="mt-4 font-medium text-white">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2.5rem] border border-white/10 bg-slate-950/75 p-8 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">Admin sign in</p>
          <h2 className="mt-2 text-3xl font-semibold text-white">Login to FlashCart control center</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Customer and staff accounts cannot enter here. Use an admin profile from the `profiles` table.
          </p>

          <div className="mt-8">
            <AuthForm
              mode="login"
              onSubmit={handleSubmit}
              onForgotPassword={handleForgotPassword}
              submitLabel="Login as admin"
              forgotLabel="Reset admin password"
              descriptionTone="admin"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
