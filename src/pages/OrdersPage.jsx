import { Download, RefreshCcw } from 'lucide-react'
import StatusPill from '../components/common/StatusPill'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency, formatDateTime } from '../lib/format'

export default function OrdersPage() {
  const { cancelSubscription, generateInvoice, orders, saveSubscription, subscriptions } = useApp()
  const { isDark } = useTheme()
  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  return (
    <div className={`rounded-[2rem] p-6 ${shellCard}`}>
      <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Order history</p>
      <h2 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Paid and verified sessions</h2>

      <div className="mt-6 space-y-4">
        {orders.length ? (
          orders.map((order) => (
            <div key={order.id} className={`rounded-[1.75rem] p-5 ${innerCard}`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className={`font-mono text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{order.id}</p>
                  <p className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(order.total_amount)}</p>
                  <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatDateTime(order.checked_out_at || order.updated_at)}</p>
                  <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {order.payment_transactions?.[0]?.payment_method || 'payment'} / {order.item_count} items / Saved {formatCurrency(
                      (order.cart_items || []).reduce((sum, item) => {
                        const compare = Number(item.products?.metadata?.compare_price || item.products?.metadata?.mrp || item.unit_price || 0)
                        return sum + Math.max(compare - Number(item.unit_price || 0), 0) * Number(item.quantity || 0)
                      }, 0),
                    )}
                  </p>
                </div>
                <div className="space-y-3 text-right">
                  <StatusPill status={order.status} />
                  <button type="button" onClick={() => generateInvoice(order)} className="secondary-button">
                    <Download size={16} />
                    <span>Invoice</span>
                  </button>
                  {order.cart_items?.[0]?.products ? (
                    <button type="button" onClick={() => saveSubscription(order.cart_items[0].products, 14)} className="secondary-button">
                      <RefreshCcw size={16} />
                      <span>Subscribe first item</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className={`rounded-[1.75rem] border border-dashed p-6 text-sm ${isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-amber-200 bg-[#fffaf3] text-slate-500'}`}>
            Completed shopping sessions will appear here after checkout.
          </div>
        )}
      </div>

      {subscriptions.length ? (
        <div className="mt-6 rounded-[1.75rem] border border-white/10 p-5">
          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Recurring subscriptions</p>
          <div className="mt-4 space-y-3">
            {subscriptions.map((subscription) => (
              <div key={subscription.id} className={`flex items-center justify-between rounded-[1.25rem] p-4 ${innerCard}`}>
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{subscription.products?.name || 'Product'}</p>
                  <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Every {subscription.cadence_days} days</p>
                </div>
                <button type="button" onClick={() => cancelSubscription(subscription.id)} className="secondary-button">
                  Pause
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
