export default function Loader({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-cyan-500/20" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-cyan-400 border-r-emerald-400" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-200">{label}</p>
        <p className="text-xs text-slate-400">Syncing products, sessions, and wallet data</p>
      </div>
    </div>
  )
}
