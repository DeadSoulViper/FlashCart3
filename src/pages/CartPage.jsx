import { MapPin, Minus, Plus, Route, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusPill from '../components/common/StatusPill'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency } from '../lib/format'

export default function CartPage() {
  const { activeSession, budgetInsights, cartItems, expressExitEligible, groupedCartItems, sharedMembers, smartAlerts, storeNavigation, totals, updateCartQuantity, removeCartItem } = useApp()
  const { isDark } = useTheme()

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section className={`rounded-[2rem] p-6 ${shellCard}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Digital cart</p>
            <h2 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Smart cart organizer</h2>
          </div>
          {activeSession ? <StatusPill status={activeSession.status} /> : null}
        </div>

        {smartAlerts.length ? (
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {smartAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-[1.5rem] border p-4 ${alert.tone === 'danger' ? (isDark ? 'border-rose-400/30 bg-rose-400/10 text-rose-100' : 'border-rose-300 bg-rose-50 text-rose-900') : isDark ? 'border-amber-400/20 bg-amber-400/10 text-amber-100' : 'border-amber-300 bg-amber-50 text-amber-900'}`}
              >
                <p className="font-semibold">{alert.title}</p>
                <p className="mt-1 text-sm">{alert.message}</p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-6 space-y-5">
          {sharedMembers.length ? (
            <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Group shopping members</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {sharedMembers.map((member) => (
                  <span key={member.id} className={`rounded-full px-3 py-1 text-xs ${isDark ? 'border border-white/10 bg-slate-900/70 text-slate-200' : 'border border-amber-200 bg-white text-slate-700'}`}>
                    {(member.profiles?.full_name || 'Member').split(' ')[0]} · {member.member_role}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {cartItems.length ? (
            Object.entries(groupedCartItems).map(([category, items]) => (
              <div key={category} className={`rounded-[1.75rem] p-5 ${innerCard}`}>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className={`text-xs uppercase tracking-[0.22em] ${isDark ? 'text-cyan-300' : 'text-cyan-500'}`}>{category}</p>
                    <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{items.length} products grouped together for faster review</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.id} className={`flex flex-col gap-4 rounded-[1.5rem] p-4 lg:flex-row lg:items-center lg:justify-between ${isDark ? 'border border-white/10 bg-slate-900/60' : 'border border-amber-100 bg-white'}`}>
                      <div className="flex items-center gap-4">
                        <img
                          src={item.products?.image_url || 'https://placehold.co/120x120/f8fafc/0f172a?text=FlashCart'}
                          alt={item.products?.name}
                          className="h-20 w-20 rounded-2xl object-cover"
                        />
                        <div>
                          <p className={`text-lg font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.products?.name}</p>
                          <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.products?.barcode}</p>
                          {item.products?.metadata?.aisle || item.products?.metadata?.shelf || item.products?.metadata?.zone ? (
                            <p className={`mt-2 inline-flex items-center gap-2 text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>
                              <MapPin size={14} />
                              <span>
                                {[item.products?.metadata?.store_name, item.products?.metadata?.zone, item.products?.metadata?.aisle, item.products?.metadata?.shelf ? `Shelf ${item.products.metadata.shelf}` : '']
                                  .filter(Boolean)
                                  .join(' / ')}
                              </span>
                            </p>
                          ) : null}
                          <div className="mt-2 flex flex-wrap gap-3 text-sm">
                            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>{formatCurrency(item.unit_price)} each</span>
                            {Number(item.products?.stock || 0) <= item.quantity ? (
                              <span className="rounded-full bg-amber-400/15 px-3 py-1 text-amber-500">Stock limit reached</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center gap-2 rounded-full px-3 py-2 ${isDark ? 'border border-white/10 bg-slate-900/90' : 'border border-amber-200 bg-[#fffaf4]'}`}>
                          <button type="button" onClick={() => updateCartQuantity(item.id, item.quantity - 1)} className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                            <Minus size={16} />
                          </button>
                          <span className={`w-8 text-center text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity}</span>
                          <button type="button" onClick={() => updateCartQuantity(item.id, item.quantity + 1)} className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                            <Plus size={16} />
                          </button>
                        </div>
                        <p className={`w-24 text-right font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(item.quantity * item.unit_price)}</p>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.id)}
                          className={`rounded-full p-3 ${isDark ? 'border border-rose-400/20 text-rose-200' : 'border border-rose-200 text-rose-500'}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className={`rounded-[1.75rem] border border-dashed p-8 text-center text-sm ${isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-amber-200 bg-[#fffaf3] text-slate-500'}`}>
              Your cart is empty. Start from the catalog to scan or add products.
            </div>
          )}
        </div>
      </section>

      <aside className={`rounded-[2rem] p-6 ${shellCard}`}>
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Cart summary</p>
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Items</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{totals.itemCount}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Unique products</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{cartItems.length}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Savings</span>
            <span className="font-semibold text-emerald-500">{formatCurrency(totals.savingsAmount)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>Budget cap</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{budgetInsights.budgetLimit ? formatCurrency(budgetInsights.budgetLimit) : 'Not set'}</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-lg font-semibold">
            <span className={isDark ? 'text-white' : 'text-slate-900'}>Total</span>
            <span className={isDark ? 'text-white' : 'text-slate-900'}>{formatCurrency(totals.totalAmount)}</span>
          </div>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Budget tracker</p>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {budgetInsights.budgetLimit
              ? budgetInsights.overLimit
                ? 'You are currently above the budget you set for this trip.'
                : `You have ${formatCurrency(budgetInsights.remaining)} left before reaching your cap.`
              : 'Set a budget from the dashboard or checkout page for proactive spending guidance.'}
          </p>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Express exit mode</p>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {expressExitEligible
              ? 'Your current basket qualifies for a fast verification lane because it is compact and low-friction.'
              : 'Keep the basket under 5 items and roughly INR 1,500 to unlock express exit.'}
          </p>
        </div>

        <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
          <div className="flex items-center gap-2">
            <Route size={16} className="text-cyan-400" />
            <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Store navigation</p>
          </div>
          <div className="mt-3 space-y-3">
            {Object.values(storeNavigation).length ? (
              Object.values(storeNavigation).map((stop) => (
                <div key={`${stop.storeName}-${stop.zone}-${stop.aisle}`} className={`rounded-[1rem] p-3 ${isDark ? 'border border-white/10 bg-slate-900/70' : 'border border-amber-100 bg-white'}`}>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{stop.storeName}</p>
                  <p className={`mt-1 text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>{stop.zone} / {stop.aisle}</p>
                  <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {stop.items.map((item) => `${item.productName}${item.shelf ? ` (Shelf ${item.shelf})` : ''}`).join(', ')}
                  </p>
                </div>
              ))
            ) : (
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Add zone, aisle, and shelf details from Admin to generate an in-store pickup route here.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Link to="/app/catalog" className="secondary-button w-full">
            Continue scanning
          </Link>
          <Link to="/app/checkout" className="primary-button w-full">
            Proceed to checkout
          </Link>
        </div>
      </aside>
    </div>
  )
}
