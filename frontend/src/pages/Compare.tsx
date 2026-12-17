import { useState } from 'react'
import { Columns3, Loader2, Plus, Trash2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type Result } from '@/lib/api'
import { Consent, ErrorBox, PageHeader, ResumeSource, SampleTag, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

const colors = ['#7c3aed', '#2563eb', '#0d9488']
type Out = Result & { job_title: string; company: string }
export default function Compare() {
  const { resume } = useApp()
  const can = useCanSend()
  const [jobs, setJobs] = useState([{ job_title: '', jd: '' }, { job_title: '', jd: '' }])
  const [out, setOut] = useState<Out[] | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const set = (i: number, k: 'job_title' | 'jd', v: string) => setJobs(jobs.map((j, x) => (x === i ? { ...j, [k]: v } : j)))
  async function run() {
    setBusy(true); setError(''); setOut(null)
    if (resume.trim().length < 50) { setError('Please provide your resume text first (at least 50 characters).'); return setBusy(false) }
    if (jobs.some((j) => j.jd.trim().length < 30)) { setError('Each job description needs at least 30 characters.'); return setBusy(false) }
    try { setOut(await api<Out[]>('/compare', 'POST', { resume_text: resume, jobs, consent: can })) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const labels = out ? out.map((o, i) => `${i + 1}. ${o.job_title}`) : []
  const chart = out ? [{ name: 'Overall', ...Object.fromEntries(out.map((o, i) => [labels[i], o.score])) },
    ...out[0].categories.map((c, ci) => ({ name: c.label, ...Object.fromEntries(out.map((o, i) => [labels[i], o.categories[ci].score])) }))] : []
  return (
    <div className="space-y-5">
      <PageHeader title="Compare jobs" subtitle="Score the same resume against two or three job descriptions." />
      <Card><CardContent className="space-y-4 pt-5"><ResumeSource />
        <div className="grid gap-3 lg:grid-cols-3">{jobs.map((j, i) => (
          <div key={i} className="space-y-2 rounded-xl border p-3">
            <div className="flex items-center justify-between text-sm font-medium">Job {i + 1}{jobs.length > 2 && <Button size="icon" variant="ghost" aria-label={`Remove job ${i + 1}`} onClick={() => setJobs(jobs.filter((_, x) => x !== i))}><Trash2 /></Button>}</div>
            <Input aria-label={`Job ${i + 1} title`} placeholder="Job title" value={j.job_title} onChange={(e) => set(i, 'job_title', e.target.value)} />
            <Textarea aria-label={`Job ${i + 1} description`} data-testid={`compare-jd-${i}`} placeholder="Job description" value={j.jd} onChange={(e) => set(i, 'jd', e.target.value)} />
          </div>))}</div>
        {jobs.length < 3 && <Button size="sm" variant="outline" onClick={() => setJobs([...jobs, { job_title: '', jd: '' }])}><Plus />Add third job</Button>}
        <Consent />
        <div><Button data-testid="run-compare" disabled={!can || busy} onClick={run}>{busy ? <Loader2 className="animate-spin" /> : <Columns3 />}Compare</Button></div>
        <ErrorBox message={error} /></CardContent></Card>
      {out && <div className="space-y-4" data-testid="out-compare">
        {out[0].demo && <SampleTag />}
        <Card><CardHeader><CardTitle>Scores by category</CardTitle></CardHeader><CardContent><div className="h-80"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart} layout="vertical" margin={{ left: 0, right: 8 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" domain={[0, 100]} fontSize={12} /><YAxis type="category" dataKey="name" width={105} fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8 }} cursor={{ fill: 'var(--muted)' }} /><Legend wrapperStyle={{ fontSize: 12 }} />
            {labels.map((l, i) => <Bar key={l} dataKey={l} fill={colors[i]} radius={[0, 4, 4, 0]} />)}
          </BarChart></ResponsiveContainer></div></CardContent></Card>
        <div className="grid gap-4 md:grid-cols-3">{out.map((o, i) => (
          <Card key={i}><CardHeader><CardTitle>{labels[i]}</CardTitle><p className="text-3xl font-bold text-brand">{o.score}</p></CardHeader>
            <CardContent className="space-y-2"><p className="text-xs font-medium">Missing skills</p><div className="flex flex-wrap gap-1.5">{o.missing_skills.length ? o.missing_skills.map((s) => <Badge key={s} variant="red">{s}</Badge>) : <span className="text-xs text-muted-foreground">None</span>}</div></CardContent></Card>))}</div>
      </div>}
    </div>
  )
}
