import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Award, FileSearch, Gauge, ScanSearch } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type AnalysisRow, type Application } from '@/lib/api'
import { Empty, ErrorBox, PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

const demoRow = (id: number, day: number, score: number, title: string, miss: number): AnalysisRow => ({ id, created_at: `2026-01-${day}T10:00:00Z`, filename: 'sample.pdf', job_title: title, company: 'Example Corp', category: '', is_demo: true, score, missing_count: miss })
const DEMO = [demoRow(-3, 24, 78, 'Backend Engineer', 2), demoRow(-2, 17, 66, 'Data Analyst', 4), demoRow(-1, 10, 54, 'Full-stack Developer', 6)]

export default function Dashboard() {
  const [rows, setRows] = useState<AnalysisRow[] | null>(null)
  const [apps, setApps] = useState<Application[]>([])
  const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    Promise.all([api<AnalysisRow[]>('/analyses'), api<Application[]>('/applications')]).then(([a, b]) => { setRows(a); setApps(b) }).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])
  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!rows) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}<Skeleton className="h-72 sm:col-span-2 lg:col-span-4" /></div>

  const real = rows.filter((r) => !r.is_demo)
  const sample = real.length === 0
  const data = sample ? DEMO : real
  const avg = Math.round(data.reduce((s, r) => s + r.score, 0) / data.length)
  const best = data.reduce((a, b) => (b.score > a.score ? b : a))
  const chart = [...data].reverse().map((r, i) => ({ n: `#${i + 1}`, score: r.score }))
  const stats = [
    ['Total analyses', String(data.length), FileSearch], ['Average score', `${avg}`, Gauge],
    ['Best matching job', best.job_title || 'Untitled', Award], ['Missing skills (all)', String(data.reduce((s, r) => s + r.missing_count, 0)), AlertCircle],
  ] as const
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Your resume analysis at a glance."><Button asChild><Link to="/app/analyze"><ScanSearch />Quick analysis</Link></Button></PageHeader>
      {sample && <div data-testid="dashboard-demo" className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"><b>Demo data.</b> The numbers, chart and history below are examples. They will be replaced after your first real (non-demo) analysis.</div>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([l, v, Icon]) => (
          <Card key={l} className="p-5"><div className="flex items-center justify-between text-sm text-muted-foreground">{l}<Icon className="size-4 text-primary" /></div><p className="mt-2 truncate text-2xl font-bold" title={v}>{v}</p>{sample && <Badge variant="amber" className="mt-2">Demo data</Badge>}</Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardHeader><CardTitle>Score progress{sample && ' (demo data)'}</CardTitle></CardHeader>
          <CardContent><div className="h-60"><ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart} margin={{ left: -20, right: 8, top: 8 }}>
              <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c3aed" stopOpacity={0.35} /><stop offset="1" stopColor="#2563eb" stopOpacity={0.03} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="n" tickLine={false} axisLine={false} fontSize={12} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Area type="monotone" dataKey="score" name="Score" stroke="#7c3aed" strokeWidth={2} fill="url(#fill)" dot={{ r: 4 }} />
            </AreaChart></ResponsiveContainer></div></CardContent></Card>
        <Card><CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
          <CardContent>{rows.length === 0 && apps.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : (
            <ul className="space-y-3 text-sm">
              {rows.slice(0, 4).map((r) => <li key={r.id}><Link className="hover:underline" to={`/app/results/${r.id}`}>Analysed for <b>{r.job_title || 'Untitled role'}</b></Link>{r.is_demo && <Badge variant="amber" className="ml-2">Demo</Badge>}</li>)}
              {apps.slice(0, 3).map((a) => <li key={'a' + a.id}>Tracking <b>{a.role}</b> at {a.company} ({a.status})</li>)}
            </ul>)}</CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>Analysis history{sample && ' (demo data)'}</CardTitle></CardHeader>
        <CardContent>{data.length ? (
          <ul className="divide-y">{data.slice(0, 6).map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3 text-sm"><div className="min-w-0 flex-1"><p className="truncate font-medium">{r.job_title || 'Untitled role'}</p><p className="text-xs text-muted-foreground">{r.company || 'No company'} - {new Date(r.created_at).toLocaleDateString()}</p></div><Badge variant={r.score >= 70 ? 'green' : r.score >= 50 ? 'amber' : 'red'}>{r.score}</Badge>
              {sample ? <Badge variant="amber">Demo data</Badge> : <Button asChild size="sm" variant="outline"><Link to={`/app/results/${r.id}`}>View</Link></Button>}</li>
          ))}</ul>) : <Empty title="No analyses yet" />}</CardContent></Card>
    </div>
  )
}
