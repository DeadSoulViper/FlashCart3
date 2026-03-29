import { MoonStar, SunMedium } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition ${
        isDark
          ? 'border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/40 hover:bg-cyan-400/10'
          : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-500/40 hover:bg-cyan-50'
      }`}
      aria-label="Toggle theme"
    >
      {isDark ? <SunMedium size={18} /> : <MoonStar size={18} />}
    </button>
  )
}
