import { useState } from 'react'
import StatusPill from '../components/common/StatusPill'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency, formatDateTime } from '../lib/format'

export default function StaffVerificationPage() {
  const { addExitScan, clearExitScans, exitScanHistory, verifySession } = useApp()
  const { isDark } = useTheme()
  const [sessionCode, setSessionCode] = useState('')
  const [exitBarcode, setExitBarcode] = useState('')
  const [result, setResult] = useState(null)

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className={`rounded-[2rem] p-6 ${shellCard}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Exit gate verification</p>
        <h2 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Fast verification dashboard</h2>
        <p className={`mt-3 text-sm leading-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Enter a session UUID or QR value. Staff instantly sees items, payment status, and a basic mismatch warning before approving exit.
        </p>

        <div className="mt-6 flex gap-3">
          <input value={sessionCode} onChange={(event) => setSessionCode(event.target.value)} className="auth-input flex-1" placeholder="Session ID or QR value" />
          <button type="button" onClick={async () => setResult(await verifySession(sessionCode, exitScanHistory))} className="primary-button">
            Verify
          </button>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Smart theft detection</p>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Scan or type the items physically present at the exit. FlashCart compares them against the paid basket before releasing the shopper.
          </p>
          <div className="mt-4 flex gap-3">
            <input value={exitBarcode} onChange={(event) => setExitBarcode(event.target.value)} className="auth-input flex-1" placeholder="Scan or type exit barcode" />
            <button
              type="button"
              className="secondary-button"
              onClick={async () => {
                if (!exitBarcode.trim()) return
                await addExitScan(exitBarcode)
                setExitBarcode('')
              }}
            >
              Add
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {exitScanHistory.length ? (
              exitScanHistory.slice(0, 6).map((entry) => (
                <div key={entry.id} className="flex items-center justify-between text-sm">
                  <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{entry.productName}</span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{entry.barcode}</span>
                </div>
              ))
            ) : (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Exit scan items will appear here.</p>
            )}
          </div>
          {exitScanHistory.length ? (
            <button type="button" onClick={() => clearExitScans()} className="secondary-button mt-4">
              Clear exit scans
            </button>
          ) : null}
        </div>
      </section>

      <section className={`rounded-[2rem] p-6 ${shellCard}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Verification result</p>
        {result ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{result.session_id}</h3>
              <StatusPill status={result.status} />
            </div>

            {result.flaggedMismatch ? (
              <div className={`rounded-[1.5rem] border p-4 ${isDark ? 'border-rose-400/30 bg-rose-400/10 text-rose-100' : 'border-rose-300 bg-rose-50 text-rose-900'}`}>
                <p className="font-semibold">Basic fraud signal detected</p>
                <p className="mt-1 text-sm">Scanned count {result.scannedCount} does not match expected count {result.expectedCount}. Review basket before release.</p>
              </div>
            ) : (
              <div className={`rounded-[1.5rem] border p-4 ${isDark ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' : 'border-emerald-300 bg-emerald-50 text-emerald-900'}`}>
                <p className="font-semibold">No mismatch detected</p>
                <p className="mt-1 text-sm">Payment status and cart count look consistent for exit approval.</p>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Payment status</p>
                <p className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{result.payment_status}</p>
              </div>
              <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Payment method</p>
                <p className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{result.payment_method || 'payment'}</p>
              </div>
              <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total amount</p>
                <p className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(result.total_amount)}</p>
              </div>
              <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Checked out</p>
                <p className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatDateTime(result.checked_out_at)}</p>
              </div>
            </div>

            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Items in basket</p>
              <div className="mt-3 space-y-3">
                {(result.items || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{item.products?.name}</span>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>x{item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            {result.theftCheck?.mismatches?.length ? (
              <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Mismatch details</p>
                <div className="mt-3 space-y-2">
                  {result.theftCheck.mismatches.map((mismatch) => (
                    <div key={mismatch.productId} className="flex items-center justify-between text-sm">
                      <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{result.items.find((item) => item.product_id === mismatch.productId)?.products?.name || 'Unknown item'}</span>
                      <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Expected {mismatch.expected} / scanned {mismatch.scanned}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className={`mt-6 rounded-[1.75rem] border border-dashed p-6 text-sm ${isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-amber-200 bg-[#fffaf3] text-slate-500'}`}>
            Nothing verified yet. Scan or paste a shopper session to validate exit readiness.
          </div>
        )}
      </section>
    </div>
  )
}
