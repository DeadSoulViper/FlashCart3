import { QRCodeCanvas } from 'qrcode.react'
import { BellRing, Gift, Mic, ReceiptText, RefreshCcw, ScanFace, Users2, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import Loader from '../components/common/Loader'
import StatCard from '../components/common/StatCard'
import StatusPill from '../components/common/StatusPill'
import { useApp } from '../hooks/useApp'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency, formatDateTime } from '../lib/format'

const SHOPPING_MODE_OPTIONS = [
  { value: 'balanced', label: 'Quick Trip' },
  { value: 'focused', label: 'Work Mode' },
  { value: 'healthy', label: 'Healthy Basket' },
  { value: 'comfort', label: 'Comfort Picks' },
  { value: 'family', label: 'Family Shopping' },
  { value: 'premium', label: 'Premium Picks' },
]

function ToneCard({ alert, isDark }) {
  const toneClasses = {
    warning: isDark ? 'border-amber-400/30 bg-amber-400/10 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900',
    danger: isDark ? 'border-rose-400/30 bg-rose-400/10 text-rose-100' : 'border-rose-300 bg-rose-50 text-rose-900',
    info: isDark ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-100' : 'border-cyan-300 bg-cyan-50 text-cyan-900',
  }

  return (
    <div className={`rounded-[1.5rem] border p-4 ${toneClasses[alert.tone] || toneClasses.info}`}>
      <p className="font-semibold">{alert.title}</p>
      <p className="mt-1 text-sm leading-6 opacity-90">{alert.message}</p>
    </div>
  )
}

function MiniBars({ data, isDark, formatValue = (value) => value }) {
  const max = Math.max(...data.map((item) => item.amount || item.count || 0), 1)
  return (
    <div className="space-y-3">
      {data.map((item) => {
        const value = item.amount ?? item.count ?? 0
        return (
          <div key={item.label} className="grid grid-cols-[72px_minmax(0,1fr)_90px] items-center gap-3">
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.label}</span>
            <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
              <div className="h-2 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400" style={{ width: `${Math.max((value / max) * 100, 8)}%` }} />
            </div>
            <span className={`text-right text-xs font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{formatValue(value)}</span>
          </div>
        )
      })}
    </div>
  )
}

export default function DashboardPage() {
  const { profile } = useAuth()
  const { isDark } = useTheme()
  const {
    activeSession,
    achievements,
    analytics,
    budgetInsights,
    expenseInsights,
    expressExitEligible,
    faceVerification,
    heatmapSummary,
    isOffline,
    joinSharedSession,
    loading,
    notifications,
    orders,
    receiptScans,
    recommendations,
    restockReminders,
    rewardPoints,
    scanHistory,
    scanReceiptText,
    setShoppingMood,
    shoppingMood,
    sharedMembers,
    smartAlerts,
    subscriptions,
    syncOfflineQueue,
    totals,
    wallet,
  } = useApp()
  const [sharedCode, setSharedCode] = useState('')
  const [receiptText, setReceiptText] = useState('')

  if (loading.boot) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center rounded-[2rem] border border-white/10 bg-slate-950/60">
        <Loader />
      </div>
    )
  }

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-5">
        <StatCard label="Cart total" value={formatCurrency(totals.totalAmount)} hint="Live total from your active cart" accent="cyan" />
        <StatCard label="Savings" value={formatCurrency(totals.savingsAmount)} hint="Discounts and price wins detected" accent="emerald" />
        <StatCard label="Wallet balance" value={formatCurrency(wallet?.balance)} hint="Top up for faster checkout" accent="amber" />
        <StatCard label="Reward points" value={rewardPoints} hint="Gamified loyalty score" accent="violet" />
        <StatCard label="Orders completed" value={orders.length} hint="Paid or verified sessions" accent="cyan" />
      </section>

      {smartAlerts.length ? (
        <section className="grid gap-4 lg:grid-cols-3">
          {smartAlerts.map((alert) => (
            <ToneCard key={alert.id} alert={alert} isDark={isDark} />
          ))}
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Current shopping session</p>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{profile?.full_name || 'Shopper'} session</h2>
              <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Collaborative, budget-aware, voice-assisted checkout with express exit and face verification.
              </p>
            </div>
            {activeSession ? <StatusPill status={activeSession.status} /> : null}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className={`rounded-[1.75rem] p-4 ${isDark ? 'border border-white/10 bg-white text-slate-900' : 'border border-amber-200 bg-white'}`}>
              <QRCodeCanvas value={activeSession?.qr_code_value || activeSession?.id || 'flashcart'} size={180} className="mx-auto" />
              <p className="mt-3 break-all text-center text-xs">{activeSession?.qr_code_value || activeSession?.id || 'No active session'}</p>
              {expressExitEligible ? <p className="mt-3 text-center text-xs font-semibold text-emerald-500">Express exit eligible</p> : null}
            </div>

            <div className="grid gap-4">
              <div className={`rounded-[1.5rem] p-5 ${innerCard}`}>
                <div className="grid gap-4 sm:grid-cols-4">
                  <div>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Items</p>
                    <p className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{totals.itemCount}</p>
                  </div>
                  <div>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Budget left</p>
                    <p className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{budgetInsights.budgetLimit ? formatCurrency(budgetInsights.remaining) : 'Not set'}</p>
                  </div>
                  <div>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Members</p>
                    <p className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{sharedMembers.length || 1}</p>
                  </div>
                  <div>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Face pay</p>
                    <p className={`mt-2 text-xl font-semibold ${faceVerification.verified ? 'text-emerald-500' : isDark ? 'text-white' : 'text-slate-900'}`}>
                      {faceVerification.verified ? 'Ready' : 'Pending'}
                    </p>
                  </div>
                </div>
              </div>

              <div className={`rounded-[1.5rem] p-5 ${innerCard}`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Group shopping mode</p>
                    <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Share the current QR/session code or join someone else&apos;s cart.</p>
                  </div>
                  <Users2 className="text-cyan-400" size={18} />
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input value={sharedCode} onChange={(event) => setSharedCode(event.target.value)} className="auth-input flex-1" placeholder="Paste shared session code" />
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={async () => {
                      await joinSharedSession(sharedCode)
                      setSharedCode('')
                    }}
                  >
                    Join session
                  </button>
                </div>
                {sharedMembers.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {sharedMembers.map((member) => (
                      <span key={member.id} className={`rounded-full px-3 py-1 text-xs ${isDark ? 'border border-white/10 bg-white/5 text-slate-200' : 'border border-amber-200 bg-white text-slate-700'}`}>
                        {(member.profiles?.full_name || 'Member').split(' ')[0]} · {member.member_role}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/app/catalog" className="primary-button">Scan products</Link>
                <Link to="/app/cart" className="secondary-button">Review cart</Link>
                <Link to="/app/checkout" className="secondary-button">
                  <ScanFace size={16} />
                  <span>{faceVerification.verified ? 'Face verified' : 'Open face scan'}</span>
                </Link>
                {isOffline ? (
                  <button type="button" onClick={() => syncOfflineQueue()} className="secondary-button">
                    <RefreshCcw size={16} />
                    <span>Sync offline scans</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className={`rounded-[2rem] p-6 ${shellCard}`}>
            <div className="flex items-center gap-2">
              <Gift size={18} className="text-cyan-400" />
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Gamification and achievements</p>
            </div>
            <div className="mt-4 space-y-3">
              {achievements.map((achievement) => (
                <div key={achievement.id} className={`rounded-[1.25rem] p-4 ${achievement.unlocked ? (isDark ? 'border border-emerald-400/20 bg-emerald-400/10' : 'border border-emerald-200 bg-emerald-50') : innerCard}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{achievement.title}</p>
                      <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{achievement.description}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${achievement.unlocked ? (isDark ? 'bg-emerald-500/20 text-emerald-100' : 'bg-emerald-100 text-emerald-700') : isDark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                      {achievement.unlocked ? 'Unlocked' : 'In progress'}
                    </span>
                  </div>
                  <div className={`mt-4 h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                    <div
                      className={`h-2 rounded-full ${achievement.unlocked ? 'bg-gradient-to-r from-emerald-400 to-cyan-400' : 'bg-gradient-to-r from-cyan-400 to-sky-400'}`}
                      style={{ width: `${Math.max(achievement.progress, 8)}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{achievement.progressLabel}</span>
                    <span className={isDark ? 'text-cyan-300' : 'text-cyan-700'}>{achievement.reward}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-[2rem] p-6 ${shellCard}`}>
            <div className="flex items-center gap-2">
              <BellRing size={18} className="text-cyan-400" />
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Auto restock and subscriptions</p>
            </div>
            <div className="mt-4 space-y-3">
              {restockReminders.length ? restockReminders.map((reminder) => (
                <div key={reminder.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{reminder.product?.name || 'Item'}</p>
                  <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Due in {reminder.dueInDays} day(s) · cadence {reminder.cadenceDays} days
                  </p>
                </div>
              )) : (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Recurring purchase reminders will appear after a few completed orders.</p>
              )}
              {subscriptions.length ? <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{subscriptions.length} active subscription items running.</p> : null}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <div className="flex items-center gap-2">
            <Mic size={18} className="text-cyan-400" />
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Personalization engine</p>
          </div>
          <h3 className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Mood-based recommendations and expense insights</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {SHOPPING_MODE_OPTIONS.map((mood) => (
              <button
                key={mood.value}
                type="button"
                onClick={() => setShoppingMood(mood.value)}
                className={`rounded-full px-4 py-2 text-sm ${shoppingMood === mood.value ? (isDark ? 'bg-cyan-400/15 text-cyan-100' : 'bg-slate-900 text-white') : isDark ? 'border border-white/10 bg-white/5 text-slate-300' : 'border border-amber-200 bg-white text-slate-700'}`}
              >
                {mood.label}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Suggested next buys</p>
              <div className="mt-3 space-y-3">
                {recommendations.length ? recommendations.map((product) => (
                  <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className={isDark ? 'text-slate-200' : 'text-slate-800'}>{product.name}</p>
                      <p className={isDark ? 'text-slate-500' : 'text-slate-500'}>{product.reason}</p>
                    </div>
                    <span className="font-semibold text-cyan-400">{formatCurrency(product.price)}</span>
                  </div>
                )) : <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Complete purchases to improve personalization.</p>}
              </div>
            </div>

            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>AI-style expense coach</p>
              <p className={`mt-3 text-sm leading-7 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{expenseInsights.summary}</p>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Average order</span><span className={isDark ? 'text-white' : 'text-slate-900'}>{formatCurrency(expenseInsights.averageOrder)}</span></div>
                <div className="flex justify-between"><span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Top category</span><span className={isDark ? 'text-white' : 'text-slate-900'}>{expenseInsights.topCategory}</span></div>
              </div>
            </div>
          </div>
        </div>

        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <div className="flex items-center gap-2">
            <ReceiptText size={18} className="text-cyan-400" />
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Receipt digitizer</p>
          </div>
          <h3 className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Smart receipt scanner for offline bills</h3>
          <textarea
            value={receiptText}
            onChange={(event) => setReceiptText(event.target.value)}
            rows={6}
            className="auth-input mt-4"
            placeholder="Paste receipt text here, one line per item, to convert offline bills into digital records."
          />
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              className="secondary-button"
              onClick={async () => {
                await scanReceiptText(receiptText)
                setReceiptText('')
              }}
            >
              Digitize receipt
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {receiptScans.slice(0, 3).map((scan) => (
              <div key={scan.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{scan.parsed_items?.length || 0} parsed line items</p>
                <p className={`mt-1 text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{formatDateTime(scan.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr_1fr]">
        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Spending analytics</p>
          <div className="mt-4 space-y-6">
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`mb-4 text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Monthly</p>
              <MiniBars data={analytics.monthly.length ? analytics.monthly : [{ label: 'Now', amount: 0 }]} isDark={isDark} formatValue={formatCurrency} />
            </div>
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`mb-4 text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Weekly</p>
              <MiniBars data={analytics.weekly.length ? analytics.weekly : [{ label: 'Now', amount: 0 }]} isDark={isDark} formatValue={formatCurrency} />
            </div>
          </div>
        </div>

        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-cyan-400" />
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Behavior analytics</p>
          </div>
          <div className="mt-4 space-y-4">
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Store heatmap preview</p>
              <MiniBars data={heatmapSummary.hotZones.length ? heatmapSummary.hotZones : [{ label: 'Catalog', count: 1 }]} isDark={isDark} />
            </div>
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Recent scans</p>
              <div className="mt-3 space-y-3">
                {scanHistory.slice(0, 4).map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className={isDark ? 'text-slate-200' : 'text-slate-800'}>{entry.name}</p>
                      <p className={isDark ? 'text-slate-500' : 'text-slate-500'}>{entry.source}</p>
                    </div>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{entry.barcode}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className={`rounded-[2rem] p-6 ${shellCard}`}>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Recent orders and alerts</p>
          <div className="mt-4 space-y-3">
            {orders.slice(0, 3).map((order) => (
              <div key={order.id} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(order.total_amount)}</p>
                    <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatDateTime(order.checked_out_at || order.updated_at)}</p>
                  </div>
                  <StatusPill status={order.status} />
                </div>
              </div>
            ))}
            {!orders.length ? <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Paid sessions will show up here after checkout.</p> : null}
            {notifications.slice(0, 2).map((notification) => (
              <div key={notification.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{notification.title}</p>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{notification.message}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
