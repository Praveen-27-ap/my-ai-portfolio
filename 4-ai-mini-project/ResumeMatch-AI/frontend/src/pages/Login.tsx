import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Logo, ThemeButton, ErrorBox } from '@/components/shared'
import { useAuth } from '@/components/auth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { authEnabled, supabase } from '@/lib/supabase'

export default function Login() {
  const { session, loading } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  if (!authEnabled) return <Navigate to="/app/dashboard" replace />
  if (!loading && session) return <Navigate to={from && from.startsWith('/app') ? from : '/app/dashboard'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (mode === 'signup') {
      if (password.length < 8) return setError('Use a password of at least 8 characters.')
      if (password !== confirm) return setError('The two passwords do not match.')
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
        if (error) setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message)
      } else {
        const { data, error } = await supabase!.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/login` } })
        if (error) setError(error.message)
        else if (!data.session) setSent(true) // email confirmation is switched on in Supabase
      }
    } catch {
      setError('Could not reach the login service. Check your internet connection and try again.')
    } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="absolute right-4 top-4"><ThemeButton /></div>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center"><Logo /></div>
        <Card className="p-6">
          {sent ? (
            <div className="space-y-3 text-center" data-testid="check-email">
              <MailCheck className="mx-auto size-10 text-brand" />
              <h1 className="text-lg font-semibold">Check your email</h1>
              <p className="text-sm text-muted-foreground">If <b>{email}</b> can be registered, we sent a confirmation link. Open it, then come back and log in.</p>
              <Button variant="outline" onClick={() => { setSent(false); setMode('login') }}>Back to log in</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate={false}>
              <div>
                <h1 className="text-lg font-semibold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
                <p className="text-sm text-muted-foreground">{mode === 'login' ? 'Log in to see your resume analyses.' : 'Your resumes and results stay private to your account.'}</p>
              </div>
              <label className="block text-xs font-medium">Email
                <Input className="mt-1" type="email" autoComplete="email" required data-testid="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label className="block text-xs font-medium">Password
                <Input className="mt-1" type="password" required minLength={mode === 'signup' ? 8 : undefined} data-testid="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {mode === 'signup' && (
                <label className="block text-xs font-medium">Confirm password
                  <Input className="mt-1" type="password" required autoComplete="new-password" data-testid="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
              )}
              <ErrorBox message={error} />
              <Button type="submit" className="w-full" disabled={busy} data-testid="submit">{busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}</Button>
              <p className="text-center text-sm text-muted-foreground">
                {mode === 'login' ? 'New here? ' : 'Already have an account? '}
                <button type="button" className="font-medium text-brand underline-offset-4 hover:underline" data-testid="switch"
                  onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>{mode === 'login' ? 'Create an account' : 'Log in'}</button>
              </p>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
