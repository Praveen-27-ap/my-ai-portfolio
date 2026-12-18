import { createClient } from '@supabase/supabase-js'

// Both values are PUBLIC by design (the anon / publishable key is meant to be visible in a browser).
// NEVER put the service_role key or your database password in a VITE_ variable.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** False when the variables are missing: the app then runs in local single-user mode with no login. */
export const authEnabled = Boolean(url && key)
export const supabase = authEnabled ? createClient(url!, key!) : null
