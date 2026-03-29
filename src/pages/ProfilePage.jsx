import { toast } from 'sonner'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth()

  async function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    if (!supabase || !user) return

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: formData.get('full_name'),
        phone: formData.get('phone'),
      })
      .eq('id', user.id)

    if (error) throw error
    await refreshProfile()
    toast.success('Profile updated')
  }

  return (
    <div className="rounded-[2rem] border border-white/10 bg-slate-950/65 p-6">
      <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Profile</p>
      <h2 className="mt-2 text-2xl font-semibold text-white">Shopper identity and contact data</h2>
      {!isSupabaseConfigured ? (
        <div className="mt-6 rounded-[1.75rem] border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
          Connect Supabase to edit profile details and sync them into the `profiles` table.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 max-w-xl space-y-4">
          <input name="full_name" defaultValue={profile?.full_name || ''} placeholder="Full name" className="auth-input" />
          <input name="phone" defaultValue={profile?.phone || ''} placeholder="Phone number" className="auth-input" />
          <input value={user?.email || ''} disabled className="auth-input opacity-60" />
          <button type="submit" className="primary-button">
            Save changes
          </button>
        </form>
      )}
    </div>
  )
}
