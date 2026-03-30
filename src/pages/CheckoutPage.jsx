import { useState } from 'react'
import { CheckCircle2, ReceiptText, RotateCcw, ShieldCheck, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import FaceVerificationPanel from '../components/checkout/FaceVerificationPanel'
import { PAYMENT_METHODS } from '../lib/config'
import { useApp } from '../hooks/useApp'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency } from '../lib/format'
import { supabase, supabaseUrl } from '../lib/supabase'

function decodeJwtPayload(token) {
  if (!token) return null
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const decoded = atob(padded)
    const utf8 = decodeURIComponent(
      decoded
        .split('')
        .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    return JSON.parse(utf8)
  } catch {
    return null
  }
}

export default function CheckoutPage() {
  const { activeSession, budgetInsights, cartItems, checkout, completeFaceVerification, faceVerification, loading, resetFaceVerification, setBudgetLimit, totals, wallet, isRazorpayConfigured } = useApp()
  const { signOut } = useAuth()
  const { isDark } = useTheme()
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].id)
  const [budgetDraft, setBudgetDraft] = useState(budgetInsights.budgetLimit ? String(budgetInsights.budgetLimit) : '')
  const [sessionHealth, setSessionHealth] = useState(null)
  const [checkingSession, setCheckingSession] = useState(false)

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const activePayment = isDark ? 'border-cyan-400/50 bg-cyan-400/10' : 'border-cyan-400/50 bg-cyan-50'
  const passivePayment = isDark ? 'border-white/10 bg-white/5 hover:border-white/20' : 'border-amber-200 bg-[#fffaf3] hover:border-amber-400/60'
  const projectRefFromUrl = (() => {
    try {
      return new URL(supabaseUrl).hostname.split('.')[0]
    } catch {
      return 'unknown'
    }
  })()

  async function checkSessionHealth() {
    if (!supabase) {
      const nextHealth = {
        hasSession: false,
        isValid: false,
        message: 'Supabase is not configured in this environment.',
        projectRef: projectRefFromUrl,
      }
      setSessionHealth(nextHealth)
      return nextHealth
    }

    setCheckingSession(true)
    try {
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        const nextHealth = {
          hasSession: false,
          isValid: false,
          message: error.message || 'Unable to read the current login session.',
          projectRef: projectRefFromUrl,
        }
        setSessionHealth(nextHealth)
        return nextHealth
      }

      const session = data.session
      const payload = decodeJwtPayload(session?.access_token)
      if (!session?.access_token) {
        const nextHealth = {
          hasSession: false,
          isValid: false,
          message: 'No active Supabase access token is stored in the browser.',
          projectRef: projectRefFromUrl,
        }
        setSessionHealth(nextHealth)
        return nextHealth
      }

      const userCheck = await supabase.auth.getUser(session.access_token)
      const isValid = !userCheck.error && !!userCheck.data.user
      const nextHealth = {
        hasSession: true,
        isValid,
        message: isValid
          ? 'Your Supabase token is valid for this project.'
          : userCheck.error?.message || 'The current access token is being rejected by Supabase.',
        projectRef: projectRefFromUrl,
        jwtRef: payload?.ref || 'unknown',
        userId: session.user?.id || payload?.sub || 'unknown',
        expiresAt: payload?.exp ? new Date(payload.exp * 1000).toLocaleString() : 'unknown',
        issuedAt: payload?.iat ? new Date(payload.iat * 1000).toLocaleString() : 'unknown',
      }
      setSessionHealth(nextHealth)
      return nextHealth
    } catch (error) {
      const nextHealth = {
        hasSession: false,
        isValid: false,
        message: error.message || 'Unable to validate the current token.',
        projectRef: projectRefFromUrl,
      }
      setSessionHealth(nextHealth)
      return nextHealth
    } finally {
      setCheckingSession(false)
    }
  }

  async function resetSessionHealth() {
    try {
      await signOut()
      setSessionHealth({
        hasSession: false,
        isValid: false,
        message: 'Local session cleared. Sign in again, then retry payment.',
        projectRef: projectRefFromUrl,
      })
      toast.success('Session cleared. Sign in again before paying.')
    } catch (error) {
      toast.error(error.message || 'Unable to clear the current session')
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section className={`rounded-[2rem] p-6 ${shellCard}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Secure checkout</p>
        <h2 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Complete payment and lock the shopping session</h2>

        <div className={`mt-6 grid gap-4 rounded-[1.75rem] p-5 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Budget tracker</p>
              <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Set a shopping cap and FlashCart will warn you before over-spending.</p>
            </div>
            <Wallet size={18} className="text-cyan-400" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} className="auth-input flex-1" placeholder="Set budget in INR" />
            <button type="button" onClick={() => setBudgetLimit(budgetDraft)} className="secondary-button">
              Save budget
            </button>
          </div>
          {budgetInsights.budgetLimit ? (
            <p className={`text-sm ${budgetInsights.overLimit ? 'text-rose-400' : budgetInsights.nearLimit ? 'text-amber-500' : isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {budgetInsights.overLimit
                ? 'Your total is above the budget limit.'
                : budgetInsights.nearLimit
                  ? 'You are near your shopping limit.'
                  : `You still have ${formatCurrency(budgetInsights.remaining)} left in budget.`}
            </p>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4">
          {PAYMENT_METHODS.map((method) => (
            <button
              key={method.id}
              type="button"
              onClick={() => setPaymentMethod(method.id)}
              disabled={method.id === 'razorpay' && !isRazorpayConfigured}
              className={`rounded-[1.75rem] border p-5 text-left transition ${paymentMethod === method.id ? activePayment : passivePayment} ${method.id === 'razorpay' && !isRazorpayConfigured ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{method.label}</p>
                  <p className={`mt-2 text-sm leading-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{method.description}</p>
                </div>
                {paymentMethod === method.id ? <CheckCircle2 className="text-cyan-300" /> : null}
              </div>
            </button>
          ))}
        </div>

        <div className={`mt-6 rounded-[1.75rem] p-5 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'}`}>
          <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Checkout protection</p>
          <p className={`mt-2 text-sm leading-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Wallet payments are finalized through PostgreSQL RPC protection. Razorpay payments create a server-side order and verify the payment signature before the session is marked as paid, preventing duplicate transactions.
          </p>
          <FaceVerificationPanel faceVerification={faceVerification} onVerified={completeFaceVerification} onReset={resetFaceVerification} />
        </div>

        {!isRazorpayConfigured ? (
          <div className={`mt-4 rounded-[1.5rem] border p-4 text-sm ${isDark ? 'border-amber-400/20 bg-amber-400/10 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
            Add `VITE_RAZORPAY_KEY_ID` to your local `.env`, then deploy the `razorpay-checkout` Edge Function with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` secrets to activate real Razorpay test payments.
          </div>
        ) : null}

        <button
          type="button"
          disabled={!activeSession || !cartItems.length || loading.checkout}
          onClick={async () => {
            try {
              await checkout({ paymentMethod, requireFaceVerification: true })
            } catch (error) {
              toast.error(error.message || 'Unable to complete checkout')
            }
          }}
          className="primary-button mt-6 w-full"
        >
          <span>{loading.checkout ? 'Processing payment...' : `Pay ${formatCurrency(totals.totalAmount)}`}</span>
        </button>
      </section>

      <aside className={`rounded-[2rem] p-6 ${shellCard}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Order summary</p>
        <div className="mt-6 space-y-4">
          {cartItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                {item.products?.name} x{item.quantity}
              </span>
              <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{formatCurrency(item.quantity * item.unit_price)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-3 border-t border-white/10 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Wallet balance</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{formatCurrency(wallet?.balance)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Discounts / savings</span>
            <span className="font-semibold text-emerald-500">{formatCurrency(totals.savingsAmount)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Budget usage</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>
              {budgetInsights.budgetLimit ? `${budgetInsights.usage.toFixed(0)}%` : 'Not set'}
            </span>
          </div>
          <div className="flex items-center justify-between text-lg font-semibold">
            <span className={isDark ? 'text-white' : 'text-slate-900'}>Total due</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{formatCurrency(totals.totalAmount)}</span>
          </div>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'}`}>
          <div className="flex items-center gap-2">
            <ReceiptText size={18} className="text-cyan-400" />
            <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Auto bill generation</p>
          </div>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            After a successful payment, you can generate a printable invoice from the Orders page.
          </p>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'}`}>
          <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment security status</p>
          <p className={`mt-2 text-sm ${faceVerification.verified ? 'text-emerald-500' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {faceVerification.verified ? `Live face verification completed via ${faceVerification.method || 'camera'} and checkout can proceed.` : 'Run the live face verification before paying.'}
          </p>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-cyan-400" />
              <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Session health check</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={checkSessionHealth} className="secondary-button px-4 py-2 text-xs" disabled={checkingSession}>
                {checkingSession ? 'Checking...' : 'Check session'}
              </button>
              <button type="button" onClick={resetSessionHealth} className="secondary-button px-4 py-2 text-xs">
                <span className="inline-flex items-center gap-2">
                  <RotateCcw size={14} />
                  Reset session
                </span>
              </button>
            </div>
          </div>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Use this before Razorpay if you see invalid JWT or forced logout issues.
          </p>
          {sessionHealth ? (
            <div className={`mt-4 space-y-2 rounded-[1.25rem] p-4 text-sm ${sessionHealth.isValid ? isDark ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-100' : 'border border-emerald-200 bg-emerald-50 text-emerald-900' : isDark ? 'border border-rose-500/20 bg-rose-500/10 text-rose-100' : 'border border-rose-200 bg-rose-50 text-rose-900'}`}>
              <p className="font-medium">{sessionHealth.message}</p>
              <div className={`grid gap-2 sm:grid-cols-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                <p>Project ref: {sessionHealth.projectRef}</p>
                <p>JWT ref: {sessionHealth.jwtRef || 'unknown'}</p>
                <p>User ID: {sessionHealth.userId || 'unknown'}</p>
                <p>Session present: {sessionHealth.hasSession ? 'yes' : 'no'}</p>
                <p>Issued at: {sessionHealth.issuedAt || 'unknown'}</p>
                <p>Expires at: {sessionHealth.expiresAt || 'unknown'}</p>
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  )
}
