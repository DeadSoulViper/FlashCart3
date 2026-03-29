import { useState } from 'react'
import { toast } from 'sonner'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency, formatDateTime } from '../lib/format'

export default function WalletPage() {
  const { wallet, walletTransactions, topUpWallet } = useApp()
  const { isDark } = useTheme()
  const [amount, setAmount] = useState('500')

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <section className={`rounded-[2rem] p-6 ${isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-slate-200 bg-white/85 shadow-lg shadow-slate-200/40'}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Flash wallet</p>
        <h2 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(wallet?.balance)}</h2>
        <p className={`mt-3 text-sm leading-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Keep a store wallet topped up for faster checkout and transaction-level audit trails.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {[250, 500, 1000].map((value) => (
            <button key={value} type="button" onClick={() => setAmount(String(value))} className="secondary-button justify-center">
              {formatCurrency(value)}
            </button>
          ))}
        </div>

        <div className="mt-4 flex gap-3">
          <input value={amount} onChange={(event) => setAmount(event.target.value)} className="auth-input flex-1" />
          <button
            type="button"
            onClick={async () => {
              try {
                await topUpWallet(amount)
              } catch (error) {
                toast.error(error.message || 'Unable to top up wallet')
              }
            }}
            className="primary-button"
          >
            Top up
          </button>
        </div>
      </section>

      <section className={`rounded-[2rem] p-6 ${isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-slate-200 bg-white/85 shadow-lg shadow-slate-200/40'}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Transaction history</p>
        <div className="mt-6 space-y-3">
          {walletTransactions.length ? (
            walletTransactions.map((txn) => (
              <div key={txn.id} className={`rounded-[1.5rem] p-4 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-slate-200 bg-slate-50'}`}>
                <div className="flex items-center justify-between">
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{txn.description}</p>
                  <p className={`font-medium ${txn.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {formatCurrency(txn.amount)}
                  </p>
                </div>
                <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatDateTime(txn.created_at)}</p>
              </div>
            ))
          ) : (
            <div className={`rounded-[1.75rem] border border-dashed p-6 text-sm ${isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
              Wallet top-ups and debits will appear here.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
