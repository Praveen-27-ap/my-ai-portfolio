import { useState } from 'react'
import { Compass, Loader2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Consent, CopyDownload, ErrorBox, PageHeader, ResumeSource, SampleTag, ScoreRing, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

type Data = { readiness_score: number; readiness_summary: string; roles: { title: string; fit: number; why: string; next_steps: string[] }[] }
export default function Career() {
  const { resume } = useApp()
  const can = useCanSend()
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<{ demo: boolean; data: Data } | null>(null)
  async function run() {
    setBusy(true); setError(''); setOut(null)
    try { setOut(await api('/ai/career', 'POST', { resume_text: resume, consent: can })) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  return (
    <div className="space-y-5">
      <PageHeader title="Career paths" subtitle="Job role recommendations and a career readiness estimate." />
      <Card><CardContent className="space-y-4 pt-5"><ResumeSource /><Consent />
        <Button data-testid="run-career" disabled={!can || busy} onClick={run}>{busy ? <Loader2 className="animate-spin" /> : <Compass />}Recommend roles</Button>
        <ErrorBox message={error} /></CardContent></Card>
      {busy && <Skeleton className="h-48" />}
      {out && <div className="space-y-4" data-testid="out-career">
        <div className="flex flex-wrap items-center justify-between gap-2">{out.demo ? <SampleTag /> : <span className="text-xs text-muted-foreground">AI estimate. The readiness score is the model's opinion, not a measurement.</span>}
          <CopyDownload name="career-paths.txt" text={`Career readiness: ${out.data.readiness_score}/100\n${out.data.readiness_summary}\n\n` + out.data.roles.map((r) => `${r.title} (${r.fit}% fit)\n${r.why}\n${r.next_steps.map((s) => '- ' + s).join('\n')}`).join('\n\n')} /></div>
        <Card><CardContent className="flex flex-col items-center gap-5 pt-5 sm:flex-row"><ScoreRing score={out.data.readiness_score} size={150} /><div><h2 className="font-semibold">Career readiness</h2><p className="mt-1 text-sm text-muted-foreground">{out.data.readiness_summary}</p></div></CardContent></Card>
        <div className="grid gap-4 md:grid-cols-2">{out.data.roles.map((r, i) => (
          <Card key={i}><CardHeader className="flex-row items-center justify-between"><CardTitle>{r.title}</CardTitle><Badge variant="blue">{r.fit}% fit</Badge></CardHeader>
            <CardContent className="space-y-2 text-sm"><p>{r.why}</p><ul className="list-disc space-y-1 pl-5 text-muted-foreground">{r.next_steps.map((s, j) => <li key={j}>{s}</li>)}</ul></CardContent></Card>))}</div>
      </div>}
    </div>
  )
}
