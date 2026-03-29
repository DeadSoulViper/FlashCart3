export default function StatCard({ label, value, hint, accent = 'cyan' }) {
  const accentStyles = {
    cyan: 'from-cyan-500/30 to-sky-500/5',
    emerald: 'from-emerald-500/30 to-emerald-500/5',
    amber: 'from-amber-500/30 to-orange-500/5',
    violet: 'from-violet-500/30 to-fuchsia-500/5',
  }

  return (
    <div className={`rounded-3xl border border-white/10 bg-gradient-to-br ${accentStyles[accent] || accentStyles.cyan} p-6 shadow-2xl shadow-black/10`}>
      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{label}</p>
      <p className="mt-4 text-3xl font-semibold text-white">{value}</p>
      {hint ? <p className="mt-2 text-sm text-slate-300">{hint}</p> : null}
    </div>
  )
}
