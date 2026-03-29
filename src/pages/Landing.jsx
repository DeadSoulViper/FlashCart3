import { ArrowRight, ShieldCheck, Sparkles, WalletCards, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

const highlights = [
  {
    title: 'Realtime cart sync',
    text: 'Every scan updates the session instantly across shopper, admin, and store verification views.',
    icon: Zap,
  },
  {
    title: 'Secure payments',
    text: 'Wallet and simulated gateway checkout flows prevent duplicate transactions with backend validation.',
    icon: WalletCards,
  },
  {
    title: 'Staff verification',
    text: 'Gate staff can validate session IDs, payment state, and verification status in seconds.',
    icon: ShieldCheck,
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(6,182,212,0.22),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.18),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a_35%,_#111827)] text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 lg:px-6">
        <header className="flex items-center justify-between rounded-[2rem] border border-white/10 bg-slate-950/60 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">FlashCart</p>
            <h1 className="text-xl font-semibold">Smart Self-Checkout System</h1>
          </div>
          <Link to="/auth" className="secondary-button">
            <span>Launch app</span>
            <ArrowRight size={18} />
          </Link>
        </header>

        <section className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100">
              <Sparkles size={16} />
              Built for fast, queue-free retail
            </div>
            <h2 className="mt-6 max-w-4xl text-5xl font-semibold leading-tight text-white sm:text-6xl">
              Scan products, pay securely, and leave the store without standing in line.
            </h2>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              FlashCart combines Supabase Auth, Realtime cart sync, wallet payments, smart verification, and admin analytics in one production-ready stack.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link to="/auth" className="primary-button">
                <span>Start smart checkout</span>
                <ArrowRight size={18} />
              </Link>
              <a href="#features" className="secondary-button">
                <span>Explore the stack</span>
              </a>
            </div>
          </div>

          <div className="rounded-[2.5rem] border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-cyan-950/30">
            <div className="rounded-[2rem] border border-cyan-400/20 bg-gradient-to-br from-cyan-400/15 via-slate-950 to-emerald-400/10 p-6">
              <p className="text-xs uppercase tracking-[0.3em] text-cyan-200">Live shopping session</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm text-slate-400">Cart total</p>
                  <p className="mt-2 text-3xl font-semibold text-white">Rs. 1,260</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm text-slate-400">Session state</p>
                  <p className="mt-2 text-3xl font-semibold text-emerald-300">ACTIVE</p>
                </div>
              </div>
              <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-400">Unique checkout QR</p>
                <div className="mt-4 rounded-[1.5rem] border border-dashed border-cyan-300/20 p-6 text-center text-sm text-slate-200">
                  `FLASHCART-SESSION-UUID`
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="grid gap-5 pb-10 md:grid-cols-3">
          {highlights.map((item) => (
            <div key={item.title} className="rounded-[2rem] border border-white/10 bg-slate-950/60 p-6 backdrop-blur">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-200">
                <item.icon size={22} />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-white">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">{item.text}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
