import { useState } from 'react'
import { CheckCircle2, ReceiptText, ScanFace, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { PAYMENT_METHODS } from '../lib/config'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency } from '../lib/format'

export default function CheckoutPage() {
  const { activeSession, budgetInsights, cartItems, checkout, faceVerification, loading, setBudgetLimit, simulateFaceVerification, totals, wallet, isRazorpayConfigured } = useApp()
  const { isDark } = useTheme()
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].id)
  const [budgetDraft, setBudgetDraft] = useState(budgetInsights.budgetLimit ? String(budgetInsights.budgetLimit) : '')

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const activePayment = isDark ? 'border-cyan-400/50 bg-cyan-400/10' : 'border-cyan-400/50 bg-cyan-50'
  const passivePayment = isDark ? 'border-white/10 bg-white/5 hover:border-white/20' : 'border-amber-200 bg-[#fffaf3] hover:border-amber-400/60'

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
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Simulated Face ID</p>
              <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Add one more approval step before payment for secure self-checkout.
              </p>
            </div>
            <button type="button" onClick={() => simulateFaceVerification()} className="secondary-button">
              <ScanFace size={16} />
              <span>{faceVerification.verified ? 'Verified' : 'Verify face'}</span>
            </button>
          </div>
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
            {faceVerification.verified ? 'Face verification is complete and checkout can proceed.' : 'Run the face verification simulation before paying.'}
          </p>
        </div>
      </aside>
    </div>
  )
}
