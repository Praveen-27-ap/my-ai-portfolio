import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, BarChart3, Bot, Briefcase, Check, Columns3, Compass, Copy, Download, FileText, FlaskConical, History, LayoutDashboard, Map, Menu, Mic, Moon, PenLine, ScanSearch, LogOut, Settings, ShieldCheck, Sparkles, Sun, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { api, saveBlob, session, uploadResume, type AnalysisRow, type Analysis } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, Textarea } from '@/components/ui/input'
import { Dialog } from '@/components/ui/dialog'
import { signOut, useAuth } from '@/components/auth'
import { authEnabled } from '@/lib/supabase'

type App = { demo: boolean | null; dark: boolean; toggleDark: () => void; consent: boolean; setConsent: (v: boolean) => void; resume: string; setResume: (v: string) => void }
const Ctx = createContext<App>(null!)
export const useApp = () => useContext(Ctx)

export function AppProvider({ children }: { children: ReactNode }) {
  const [demo, setDemo] = useState<boolean | null>(null)
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('theme') === 'dark' } catch { return false } })
  const [consent, setConsent] = useState(false)
  const [resume, setResumeState] = useState(() => session.get('resume'))
  const auth = useAuth()
  const setResume = useCallback((v: string) => { setResumeState(v); session.set('resume', v) }, [])
  useEffect(() => { api<{ demo: boolean }>('/status').then((s) => setDemo(s.demo)).catch((e) => toast.error(e.message)) }, [])
  // Logged out (by button or an expired login): forget any resume text held in memory.
  useEffect(() => { if (authEnabled && !auth.loading && !auth.session) { setResumeState(''); setConsent(false) } }, [auth.loading, auth.session])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch { /* unavailable */ }
  }, [dark])
  return <Ctx.Provider value={{ demo, dark, toggleDark: () => setDark(!dark), consent, setConsent, resume, setResume }}>{children}</Ctx.Provider>
}

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2 font-bold"><span className="grid size-8 place-items-center rounded-lg bg-brand text-white"><Check className="size-5" strokeWidth={3} /></span>ResumeMatch <span className="text-brand">AI</span></Link>
)

export function ThemeButton() {
  const { dark, toggleDark } = useApp()
  return <Button variant="ghost" size="icon" onClick={toggleDark} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? <Sun /> : <Moon />}</Button>
}

const nav = [
  ['/app/dashboard', 'Dashboard', LayoutDashboard], ['/app/analyze', 'Analyze', ScanSearch], ['/app/improvements', 'Improvements', Sparkles],
  ['/app/builder', 'Resume builder', PenLine], ['/app/tools', 'AI tools', Bot], ['/app/roadmap', 'Skill roadmap', Map],
  ['/app/compare', 'Compare jobs', Columns3], ['/app/mock', 'Mock interview', Mic], ['/app/career', 'Career paths', Compass],
  ['/app/tracker', 'Applications', Briefcase], ['/app/history', 'History', History], ['/app/settings', 'Settings', Settings],
] as const

function AccountBox() {
  const { session: s } = useAuth()
  if (!authEnabled || !s) return null
  return (
    <div className="space-y-2 border-t pt-3 text-xs">
      <p className="truncate text-muted-foreground" title={s.user.email} data-testid="user-email">{s.user.email}</p>
      <Button variant="outline" size="sm" className="w-full" data-testid="sign-out" onClick={() => void signOut()}><LogOut />Sign out</Button>
    </div>
  )
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { demo } = useApp()
  useEffect(() => setOpen(false), [pathname])
  const links = (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {nav.map(([to, label, Icon]) => (
        <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-brand text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
          <Icon className="size-4" />{label}
        </NavLink>
      ))}
    </nav>
  )
  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:p-2">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r bg-card p-4 lg:flex">
        <Logo />{links}<div className="mt-auto space-y-3"><AccountBox /><ThemeButton /></div>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-card px-4 py-2 lg:hidden">
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></Button><Logo /><ThemeButton />
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-64 flex-col gap-4 overflow-y-auto bg-card p-4">
              <div className="flex items-center justify-between"><Logo /><Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close menu"><X /></Button></div>
              {links}
              <div className="mt-auto"><AccountBox /></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <main id="main" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          {demo && (
            <div role="status" data-testid="demo-banner" className="mb-5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <FlaskConical className="mt-0.5 size-4 shrink-0" />
              <span><b>Demo mode.</b> No Gemini API key is configured, so every AI feature shows fixed sample results that are not about your resume. Add <code>GEMINI_API_KEY</code> to <code>.env</code> and restart for real output.</span>
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>
      {children}
    </div>
  )
}

export function Empty({ icon: Icon = FileText, title, children }: { icon?: typeof FileText; title: string; children?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted"><Icon className="size-6 text-muted-foreground" /></span>
      <h2 className="font-semibold">{title}</h2><div className="text-sm text-muted-foreground">{children}</div>
    </Card>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  if (!message) return null
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
      <AlertTriangle className="size-4 shrink-0" /><span className="min-w-0 flex-1">{message}</span>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export const SampleTag = () => <span data-testid="sample-tag" className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900"><FlaskConical className="size-3" />Demo sample - not real output</span>

export function CopyDownload({ text, name }: { text: string; name?: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); toast.success('Copied'); setTimeout(() => setDone(false), 1500) } catch { toast.error('Could not access the clipboard') }
  }
  return (
    <span className="inline-flex gap-1">
      <Button size="sm" variant="outline" onClick={copy}>{done ? <Check /> : <Copy />}Copy</Button>
      {name && <Button size="sm" variant="outline" onClick={() => saveBlob(new Blob([text], { type: 'text/plain' }), name)}><Download />Download</Button>}
    </span>
  )
}

export function Consent() {
  const { demo, consent, setConsent } = useApp()
  if (demo) return <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4" />Demo mode: nothing is sent to Gemini.</p>
  return (
    <label className="flex items-start gap-2 rounded-xl bg-muted p-3 text-xs">
      <input type="checkbox" data-testid="consent" className="mt-0.5 size-4 accent-violet-600" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
      <span>I agree to send my resume/job text to Google Gemini for processing. Emails and phone numbers are redacted first; names and other details are not. On Gemini's free tier, Google may use submitted content to improve its products.</span>
    </label>
  )
}

/** Returns true when an AI action is allowed right now. */
export function useCanSend() {
  const { demo, consent } = useApp()
  return demo === true || (demo === false && consent)
}

export function ResumeSource() {
  const { resume, setResume } = useApp()
  const [rows, setRows] = useState<AnalysisRow[]>([])
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { api<AnalysisRow[]>('/analyses').then(setRows).catch(() => {}) }, [])
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="resume-src" className="text-sm font-medium">Resume text</label>
        <Button size="sm" variant="outline" onClick={() => input.current?.click()}><Upload />Upload PDF/DOCX</Button>
        {rows.length > 0 && (
          <Select className="h-8 w-auto max-w-full text-xs" aria-label="Load resume from history" value="" onChange={(e) => e.target.value && api<Analysis>(`/analyses/${e.target.value}`).then((a) => setResume(a.resume_text)).catch((x) => toast.error(x.message))}>
            <option value="">Load from history...</option>
            {rows.map((r) => <option key={r.id} value={r.id}>{r.filename || 'Pasted resume'} - {r.job_title || 'Untitled'}</option>)}
          </Select>
        )}
        <input ref={input} type="file" accept=".pdf,.docx" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ''
          if (!f) return
          if (f.size > 5 * 1024 * 1024) return void toast.error('File is larger than the 5 MB limit.')
          try { setResume((await uploadResume(f, () => {})).text); toast.success('Resume text loaded') } catch (x) { toast.error((x as Error).message) }
        }} />
      </div>
      <Textarea id="resume-src" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Upload a file, load one from history, or paste your resume text here" />
    </div>
  )
}

export function ConfirmDelete({ title, description, onConfirm, label = 'Delete' }: { title: string; description: string; onConfirm: () => Promise<void>; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)} aria-label={label}><Trash2 />{label}</Button>
      <Dialog open={open} onOpenChange={setOpen} title={title} description={description}>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="destructive" data-testid="confirm-delete" onClick={async () => { try { await onConfirm(); setOpen(false) } catch (e) { toast.error((e as Error).message) } }}>Delete</Button>
        </div>
      </Dialog>
    </>
  )
}

export function ScoreRing({ score, size = 180 }: { score: number; size?: number }) {
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Match score ${score} out of 100`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <defs><linearGradient id="ring" x2="1" y2="1"><stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#2563eb" /></linearGradient></defs>
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
        <motion.circle cx="60" cy="60" r={r} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center"><span className="text-4xl font-bold" data-testid="score">{score}</span><span className="text-xs text-muted-foreground">out of 100</span></div>
    </div>
  )
}

export { BarChart3 }
