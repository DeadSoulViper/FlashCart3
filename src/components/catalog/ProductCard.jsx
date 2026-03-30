import { MapPin, PackagePlus, RefreshCcw, TrendingDown } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { formatCurrency } from '../../lib/format'

export default function ProductCard({ product, onAdd, onSubscribe }) {
  const { isDark } = useTheme()
  const safeProduct = product || {}
  const metadata = safeProduct.metadata || {}
  const comparePrice = Number(metadata.compare_price || metadata.market_price || metadata.mrp || safeProduct.price || 0)
  const savings = Math.max(comparePrice - Number(safeProduct.price || 0), 0)
  const locationLabel = [metadata.store_name, metadata.zone, metadata.aisle, metadata.shelf ? `Shelf ${metadata.shelf}` : '']
    .filter(Boolean)
    .join(' / ')

  return (
    <div className={`group overflow-hidden rounded-[2rem] transition duration-300 hover:-translate-y-1 ${isDark ? 'border border-white/10 bg-slate-950/65 hover:border-cyan-400/20' : 'border border-amber-200 bg-[#fffaf4] shadow-[0_18px_50px_rgba(180,83,9,0.10)] hover:border-amber-400/60 hover:shadow-[0_24px_60px_rgba(180,83,9,0.16)]'}`}>
      <div className={`aspect-[4/3] overflow-hidden ${isDark ? 'bg-slate-900' : 'bg-[linear-gradient(135deg,_#fde7c7,_#d7f1f7)]'}`}>
        {product.image_url ? (
          <img src={safeProduct.image_url} alt={safeProduct.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className={`flex h-full items-center justify-center text-3xl ${isDark ? 'bg-gradient-to-br from-cyan-500/20 to-emerald-500/10' : 'bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.7),_transparent_40%),linear-gradient(135deg,_#fde7c7,_#d7f1f7)] text-slate-900'}`}>
            {safeProduct.name?.[0] || '?'}
          </div>
        )}
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">{safeProduct.category || 'Uncategorized'}</p>
            <h3 className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{safeProduct.name || 'Unnamed product'}</h3>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs ${safeProduct.stock <= 0 ? 'border border-rose-300 bg-rose-50 text-rose-600' : isDark ? 'border border-white/10 text-slate-300' : 'border border-amber-200 bg-white/70 text-slate-700'}`}>
            {safeProduct.stock <= 0 ? 'Out of stock' : `${safeProduct.stock || 0} in stock`}
          </span>
        </div>
        <p className={`text-sm leading-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{safeProduct.description || 'No description available.'}</p>

        <div className="flex flex-wrap gap-2 text-xs">
          {savings > 0 ? (
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${isDark ? 'border border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
              <TrendingDown size={12} />
              Save {formatCurrency(savings)}
            </span>
          ) : (
            <span className={`rounded-full px-3 py-1 ${isDark ? 'border border-white/10 text-slate-300' : 'border border-slate-200 text-slate-600'}`}>Fair price</span>
          )}
          {locationLabel ? (
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${isDark ? 'border border-cyan-400/20 bg-cyan-400/10 text-cyan-200' : 'border border-cyan-200 bg-cyan-50 text-cyan-700'}`}>
              <MapPin size={12} />
              {locationLabel}
            </span>
          ) : null}
        </div>

        <div className="grid gap-3">
          <div className="min-w-0">
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Barcode</p>
            <p className={`break-all font-mono text-sm ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{safeProduct.barcode || 'N/A'}</p>
          </div>
          <div className="text-left">
            <p className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(safeProduct.price)}</p>
            {comparePrice > Number(safeProduct.price || 0) ? (
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Market avg {formatCurrency(comparePrice)}</p>
            ) : null}
          </div>
        </div>
        <div className="grid gap-3">
          <button type="button" onClick={() => onAdd(safeProduct)} className="secondary-button w-full justify-center whitespace-nowrap">
            <PackagePlus size={18} />
            <span>Add to cart</span>
          </button>
          {onSubscribe ? (
            <button type="button" onClick={() => onSubscribe(safeProduct)} className="secondary-button w-full justify-center whitespace-nowrap">
              <RefreshCcw size={16} />
              <span>Subscribe</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
