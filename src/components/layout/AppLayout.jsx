import { Bell, Home, QrCode, Receipt, Settings, ShieldCheck, ShoppingBag, Wallet } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import ThemeToggle from '../common/ThemeToggle'
import { useAuth } from '../../hooks/useAuth'
import { useApp } from '../../hooks/useApp'
import { useTheme } from '../../hooks/useTheme'
import { formatDateTime, getInitials } from '../../lib/format'

const baseLinks = [
  { to: '/app', label: 'Overview', icon: Home },
  { to: '/app/catalog', label: 'Catalog', icon: ShoppingBag },
  { to: '/app/cart', label: 'Cart', icon: QrCode },
  { to: '/app/checkout', label: 'Checkout', icon: Receipt },
  { to: '/app/wallet', label: 'Wallet', icon: Wallet },
  { to: '/app/orders', label: 'Orders', icon: Receipt },
  { to: '/app/profile', label: 'Profile', icon: Settings },
]

export default function AppLayout() {
  const { profile, role, signOut, isSupabaseConfigured } = useAuth()
  const { notifications } = useApp()
  const { isDark } = useTheme()

  const links = [...baseLinks]
  if (role === 'staff' || role === 'admin') links.push({ to: '/app/verify', label: 'Verify', icon: ShieldCheck })
  if (role === 'admin') links.push({ to: '/app/admin', label: 'Admin', icon: Settings })

  return (
    <div
      className={`min-h-screen ${
        isDark
          ? 'bg-[radial-gradient(circle_at_top_left,_rgba(6,182,212,0.18),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.14),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a_35%,_#111827)] text-white'
          : 'bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.18),_transparent_24%),radial-gradient(circle_at_top_right,_rgba(14,165,233,0.14),_transparent_22%),linear-gradient(180deg,_#fffaf2,_#f8efe2_40%,_#f3e7d6)] text-slate-900'
      }`}
    >
      <div className="mx-auto grid min-h-screen max-w-[1500px] gap-8 px-5 py-5 xl:grid-cols-[300px_minmax(0,1fr)] xl:px-8">
        <aside
          className={`rounded-[2rem] p-6 backdrop-blur ${
            isDark
              ? 'border border-white/10 bg-slate-950/70'
              : 'border border-amber-200/80 bg-[linear-gradient(180deg,_rgba(255,255,255,0.95),_rgba(255,247,237,0.92))] shadow-[0_20px_80px_rgba(180,83,9,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">FlashCart</p>
              <h1 className={`mt-2 text-2xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Smart Self-Checkout</h1>
            </div>
            <ThemeToggle />
          </div>

          <div className={`mt-8 rounded-3xl p-4 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-200 bg-white/80 shadow-sm shadow-amber-100/80'}`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl font-semibold ${isDark ? 'bg-cyan-400/15 text-cyan-200' : 'bg-slate-900 text-amber-100'}`}>
                {getInitials(profile?.full_name || 'Guest User')}
              </div>
              <div>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{profile?.full_name || 'Setup mode'}</p>
                <p className={`text-sm capitalize ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{role}</p>
              </div>
            </div>
            {!isSupabaseConfigured ? (
              <p className="mt-4 text-xs leading-6 text-amber-200">
                Supabase keys are missing. The UI stays available, and the backend will activate as soon as you add them.
              </p>
            ) : null}
          </div>

          <nav className="mt-8 space-y-2">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/app'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${
                    isActive
                      ? isDark
                        ? 'bg-cyan-400/15 text-cyan-100'
                        : 'bg-slate-900 text-white shadow-lg shadow-slate-300/40'
                      : isDark
                        ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                  }`
                }
              >
                <link.icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => signOut().catch(() => {})}
            className={`mt-8 w-full rounded-2xl px-4 py-3 text-sm transition ${
              isDark
                ? 'border border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/40 hover:bg-cyan-400/10'
                : 'border border-amber-200 bg-white/90 text-slate-800 hover:-translate-y-0.5 hover:border-amber-400/70 hover:bg-[#fffaf2]'
            }`}
          >
            Logout
          </button>
        </aside>

        <div className="space-y-6">
          <header
            className={`rounded-[2rem] p-6 backdrop-blur ${
              isDark
                ? 'border border-white/10 bg-slate-950/60'
                : 'border border-amber-200/80 bg-[linear-gradient(180deg,_rgba(255,255,255,0.96),_rgba(255,250,242,0.92))] shadow-[0_20px_70px_rgba(180,83,9,0.10)]'
            }`}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Retail operations in one live workspace</p>
                <h2 className={`mt-1 text-3xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Queue-free shopping, from scan to verified exit</h2>
              </div>
              <div className={`flex items-center gap-3 rounded-3xl px-4 py-3 ${isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-200 bg-white/85 shadow-sm shadow-amber-100/70'}`}>
                <Bell size={18} className={isDark ? 'text-cyan-300' : 'text-amber-600'} />
                <div>
                  <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{notifications.length} recent updates</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Last sync {notifications[0]?.created_at ? formatDateTime(notifications[0].created_at) : 'just now'}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <main className="pb-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
