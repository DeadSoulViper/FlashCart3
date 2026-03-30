import { createContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { demoProfile } from '../data/demo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const AuthContext = createContext(null)
const AUTH_BOOT_TIMEOUT_MS = 12000

function withTimeout(promise, timeoutMs, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(message)), timeoutMs)
    }),
  ])
}

async function fetchProfile(userId) {
  if (!supabase || !userId) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

function buildFallbackProfile(user) {
  if (!user) return null
  return {
    id: user.id,
    full_name: user.user_metadata?.full_name || user.email || 'FlashCart User',
    phone: user.user_metadata?.phone || '',
    role: 'customer',
    is_blocked: false,
  }
}

async function clearInvalidLocalSession() {
  if (!supabase) return
  try {
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    await supabase.auth.signOut().catch(() => {})
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(isSupabaseConfigured ? null : demoProfile)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [bootError, setBootError] = useState(null)

  async function recoverSession(reason) {
    if (!supabase) return false
    try {
      const { data, error } = await supabase.auth.refreshSession()
      if (error || !data.session) {
        await clearInvalidLocalSession()
        return false
      }

      setSession(data.session)
      setUser(data.session.user)
      try {
        const nextProfile = await withTimeout(
          fetchProfile(data.session.user.id),
          AUTH_BOOT_TIMEOUT_MS,
          'Profile lookup timed out after session recovery.',
        )
        const safeProfile = await enforceProfileAccess(nextProfile || buildFallbackProfile(data.session.user), reason)
        setProfile(safeProfile)
      } catch {
        setProfile(buildFallbackProfile(data.session.user))
      }
      return true
    } catch {
      await clearInvalidLocalSession()
      return false
    }
  }

  async function enforceProfileAccess(nextProfile, messagePrefix = '') {
    if (nextProfile?.is_blocked) {
      await supabase.auth.signOut().catch(() => {})
      throw new Error(`${messagePrefix}${messagePrefix ? ' ' : ''}This account has been blocked by an administrator.`)
    }
    return nextProfile
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return undefined
    }

    let mounted = true

    withTimeout(
      supabase.auth.getSession(),
      AUTH_BOOT_TIMEOUT_MS,
      'Supabase session restore timed out. Check your connection, environment variables, and project status.',
    )
      .then(async ({ data, error }) => {
        if (error) throw error
        if (!mounted) return
        if (data.session?.access_token) {
          const userCheck = await supabase.auth.getUser(data.session.access_token)
          if (userCheck.error || !userCheck.data.user) {
            const recovered = await recoverSession('Recovered session access denied.')
            if (!mounted) return
            if (recovered) return
            setSession(null)
            setUser(null)
            setProfile(null)
            setBootError('Your saved login session was invalid and has been cleared. Please sign in again.')
            return
          }
        }
        setSession(data.session)
        setUser(data.session?.user ?? null)
        if (data.session?.user) {
          try {
            const nextProfile = await withTimeout(
              fetchProfile(data.session.user.id),
              AUTH_BOOT_TIMEOUT_MS,
              'Profile lookup timed out. Confirm the schema finished running and the profiles table exists.',
            )
            const safeProfile = await enforceProfileAccess(nextProfile || buildFallbackProfile(data.session.user), 'Access denied.')
            if (mounted) setProfile(safeProfile)
          } catch (profileError) {
            if (mounted) {
              if (String(profileError?.message || '').includes('blocked')) {
                setBootError(profileError.message)
                setProfile(null)
                setSession(null)
                setUser(null)
              } else {
                setProfile(buildFallbackProfile(data.session.user))
              }
            }
          }
        }
      })
      .catch(async (error) => {
        if (!mounted) return
        const recovered = await recoverSession('Recovered session access denied.')
        if (!mounted) return
        if (recovered) {
          setBootError(null)
          return
        }
        const nextMessage = error.message || 'Unable to restore your session'
        setBootError(nextMessage)
        setSession(null)
        setUser(null)
        setProfile(null)
        toast.error(nextMessage)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setBootError(null)
      if (nextSession?.access_token) {
        const userCheck = await supabase.auth.getUser(nextSession.access_token)
        if (userCheck.error || !userCheck.data.user) {
          await clearInvalidLocalSession()
          setBootError('Your login session is invalid for this Supabase project. Please sign in again.')
          setSession(null)
          setUser(null)
          setProfile(null)
          return
        }
      }
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        try {
          const nextProfile = await withTimeout(
            fetchProfile(nextSession.user.id),
            AUTH_BOOT_TIMEOUT_MS,
            'Profile lookup timed out after auth state change.',
          )
          const safeProfile = await enforceProfileAccess(nextProfile || buildFallbackProfile(nextSession.user))
          setProfile(safeProfile)
        } catch (error) {
          if (String(error?.message || '').includes('blocked')) {
            setBootError(error.message)
            setSession(null)
            setUser(null)
            setProfile(null)
          } else {
            setProfile(buildFallbackProfile(nextSession.user))
          }
        }
      } else {
        setProfile(null)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function signUp({ fullName, phone, email, password }) {
    if (!supabase) {
      toast.info('Add Supabase credentials in .env to enable sign up.')
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/reset-password`,
        data: {
          full_name: fullName,
          phone,
        },
      },
    })
    if (error) throw error

    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        phone,
      })
    }
  }

  async function signIn({ email, password }) {
    if (!supabase) {
      toast.info('Add Supabase credentials in .env to enable sign in.')
      return
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function signInToRole({ email, password, requiredRole }) {
    if (!supabase) {
      toast.info('Add Supabase credentials in .env to enable sign in.')
      return
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error

    const nextProfile = await fetchProfile(data.user?.id)
    await enforceProfileAccess(nextProfile || buildFallbackProfile(data.user), 'Access denied.')
    if ((nextProfile?.role || 'customer') !== requiredRole) {
      await supabase.auth.signOut().catch(() => {})
      throw new Error(`This account does not have ${requiredRole} access.`)
    }
    return nextProfile
  }

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  async function requestPasswordReset(email) {
    if (!supabase) {
      toast.info('Add Supabase credentials in .env to enable password reset.')
      return
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  }

  async function updatePassword(password) {
    if (!supabase) {
      toast.info('Add Supabase credentials in .env to enable password reset.')
      return
    }
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  }

  async function refreshProfile() {
    if (!user || !supabase) return
    setProfile(await fetchProfile(user.id))
  }

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      bootError,
      isSupabaseConfigured,
      role: profile?.role || 'customer',
      signUp,
      signIn,
      signInToRole,
      signOut,
      requestPasswordReset,
      updatePassword,
      refreshProfile,
    }),
    [session, user, profile, loading, bootError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
