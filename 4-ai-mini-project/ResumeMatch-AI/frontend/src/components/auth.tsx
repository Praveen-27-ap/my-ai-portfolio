import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { session as tabStore } from '@/lib/api'
import { authEnabled, supabase } from '@/lib/supabase'
import { Skeleton } from '@/components/ui/skeleton'

type AuthState = { session: Session | null; loading: boolean }
const Ctx = createContext<AuthState>({ session: null, loading: false })
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(authEnabled)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_OUT') tabStore.set('resume', '') // never leave one person's resume text for the next login
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return <Ctx.Provider value={{ session, loading }}>{children}</Ctx.Provider>
}

export const signOut = async () => { await supabase?.auth.signOut() }

/** Wraps private pages. Not logged in -> /login (and back again afterwards). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const loc = useLocation()
  if (!authEnabled) return <>{children}</>
  if (loading) return <div className="p-8"><Skeleton className="h-64" /></div>
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <>{children}</>
}
