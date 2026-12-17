import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { api, type Analysis, type AnalysisRow, type Improvements as I } from '@/lib/api'
import { Consent, CopyDownload, Empty, ErrorBox, PageHeader, SampleTag, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function Picker() {
  const [rows, setRows] = useState<AnalysisRow[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<AnalysisRow[]>('/analyses').then(setRows).catch((e) => setError(e.message)) }, [])
  if (error) return <ErrorBox message={error} />
  if (!rows) return <Skeleton className="h-40" />
  if (!rows.length) return <Empty icon={Sparkles} title="Analyze a resume first"><p>Improvements are generated for a specific resume and job.</p><Button asChild className="mt-3"><Link to="/app/analyze">Go to Analyze</Link></Button></Empty>
  return <div className="space-y-2">{rows.map((r) => <Link key={r.id} to={`/app/improvements/${r.id}`} className="flex items-center justify-between rounded-xl border bg-card p-4 text-sm hover:bg-muted"><span><b>{r.job_title || 'Untitled role'}</b> - {r.filename}</span><ArrowRight className="size-4" /></Link>)}</div>
}

const Box = ({ title, copy, children }: { title: string; copy: string; children: React.ReactNode }) => (
  <Card><CardHeader className="flex-row items-center justify-between"><CardTitle>{title}</CardTitle><CopyDownload text={copy} /></CardHeader><CardContent>{children}</CardContent></Card>
)

export default function Improvements() {
  const { id } = useParams()
  const { demo } = useApp()
  const can = useCanSend()
  const [a, setA] = useState<Analysis | null>(null)
  const [data, setData] = useState<I | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setA(null); setData(null); setError('')
    if (id) api<Analysis>(`/analyses/${id}`).then((x) => { setA(x); setData(x.improvements) }).catch((e) => setError(e.message))
  }, [id])
  if (!id) return <><PageHeader title="Improvements" subtitle="Choose an analysis to get rewrite suggestions for." /><Picker /></>
  async function run(regenerate: boolean) {
    setBusy(true); setError('')
    try { setData(await api<I>(`/analyses/${id}/improvements`, 'POST', { consent: can, regenerate })) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  if (!a) return error ? <ErrorBox message={error} /> : <Skeleton className="h-64" />
  const allowed = a.is_demo || (can && demo === false)
  return (
    <div className="space-y-5">
      <PageHeader title="Improvements" subtitle={`${a.job_title || 'Untitled role'} - ${a.filename}`} />
      <p className="text-xs text-muted-foreground">Suggestions are instructed to use only facts from your resume and to show [placeholders] for missing numbers. Check every line before you use it.</p>
      {!a.is_demo && <Consent />}
      <ErrorBox message={error} />
      <Button data-testid="improve-btn" disabled={!allowed || busy} onClick={() => run(!!data)}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />}{data ? 'Regenerate' : 'Generate improvements'}</Button>
      {busy && !data && <Skeleton className="h-48" />}
      {data && (
        <div className="space-y-4" data-testid="improvements">
          {data.demo && <SampleTag />}
          <Box title="Professional summary" copy={data.summary}><p className="text-sm">{data.summary}</p></Box>
          <Card><CardHeader><CardTitle>Achievement rewriter</CardTitle></CardHeader><CardContent className="space-y-4">
            {data.bullets.map((b, i) => (
              <div key={i} className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm dark:border-red-500/30 dark:bg-red-500/10"><p className="mb-1 text-xs font-semibold uppercase">Before</p>{b.before}</div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-500/30 dark:bg-emerald-500/10"><p className="mb-1 text-xs font-semibold uppercase">After</p>{b.after}<div className="mt-2"><CopyDownload text={b.after} /></div></div>
                <p className="text-xs text-muted-foreground md:col-span-2">{b.why}</p>
              </div>
            ))}
          </CardContent></Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Box title="Projects" copy={data.projects.map((p) => `${p.name}: ${p.suggestion}`).join('\n')}><ul className="space-y-2 text-sm">{data.projects.map((p, i) => <li key={i}><b>{p.name}:</b> {p.suggestion}</li>)}</ul></Box>
            <Box title="Keywords to consider" copy={data.keywords.join(', ')}><ul className="list-disc space-y-1 pl-5 text-sm">{data.keywords.map((k, i) => <li key={i}>{k}</li>)}</ul></Box>
            <Box title="Formatting" copy={data.formatting.join('\n')}><ul className="list-disc space-y-1 pl-5 text-sm">{data.formatting.map((k, i) => <li key={i}>{k}</li>)}</ul></Box>
            <Box title="Section tips" copy={data.sections.map((s) => `${s.section}: ${s.tip}`).join('\n')}><ul className="space-y-2 text-sm">{data.sections.map((s, i) => <li key={i}><b>{s.section}:</b> {s.tip}</li>)}</ul></Box>
          </div>
        </div>
      )}
    </div>
  )
}
