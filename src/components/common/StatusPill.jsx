import { cn } from '../../lib/format'

const styles = {
  ACTIVE: 'border-amber-400/30 bg-amber-400/15 text-amber-200',
  PAID: 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200',
  VERIFIED: 'border-cyan-400/30 bg-cyan-400/15 text-cyan-200',
  unread: 'border-fuchsia-400/30 bg-fuchsia-400/15 text-fuchsia-200',
}

export default function StatusPill({ status }) {
  return (
    <span
      className={cn(
        'rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]',
        styles[status] || 'border-white/10 bg-white/5 text-slate-200',
      )}
    >
      {status}
    </span>
  )
}
