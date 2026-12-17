import { useState } from 'react'
import { ExternalLink, Loader2, Map } from 'lucide-react'
import { api } from '@/lib/api'
import { Consent, CopyDownload, ErrorBox, PageHeader, ResumeSource, SampleTag, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

type Item = { skill: string; priority: string; weeks: number; steps: string[]; search_query: string; practice_project: string }
export default function Roadmap() {
  const { resume } = useApp()
  const can = useCanSend()
  const [jd, setJd] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<{ demo: boolean; data: { items: Item[] } } | null>(null)
  async function run() {
    setBusy(true); setError(''); setOut(null)
    try { setOut(await api('/ai/roadmap', 'POST', { resume_text: resume, jd, consent: can })) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const q = encodeURIComponent
  return (
    <div className="space-y-5">
      <PageHeader title="Skill gap roadmap" subtitle="A learning plan for what stands between your resume and the role." />
      <Card><CardContent className="space-y-4 pt-5">
        <ResumeSource />
        <label className="block text-sm font-medium">Target role or job description<Textarea className="mt-2" value={jd} onChange={(e) => setJd(e.target.value)} /></label>
        <Consent />
        <Button data-testid="run-roadmap" disabled={!can || busy} onClick={run}>{busy ? <Loader2 className="animate-spin" /> : <Map />}Build roadmap</Button>
        <ErrorBox message={error} />
      </CardContent></Card>
      {busy && <Skeleton className="h-48" />}
      {out && <div className="space-y-4" data-testid="out-roadmap">
        <div className="flex flex-wrap items-center justify-between gap-2">{out.demo ? <SampleTag /> : <span className="text-xs text-muted-foreground">AI generated.</span>}
          <CopyDownload name="roadmap.txt" text={out.data.items.map((i) => `${i.skill} (${i.priority}, ~${i.weeks} weeks)\n${i.steps.map((s) => '- ' + s).join('\n')}\nPractice: ${i.practice_project}`).join('\n\n')} /></div>
        {out.data.items.map((i, k) => (
          <Card key={k}><CardHeader className="flex-row flex-wrap items-center gap-3"><CardTitle>{i.skill}</CardTitle><Badge variant={i.priority === 'High' ? 'red' : i.priority === 'Medium' ? 'amber' : 'blue'}>{i.priority} priority</Badge><span className="text-xs text-muted-foreground">about {i.weeks} weeks</span></CardHeader>
            <CardContent className="space-y-3 text-sm"><ol className="list-decimal space-y-1 pl-5">{i.steps.map((s, j) => <li key={j}>{s}</li>)}</ol>
              <p><b>Practice project:</b> {i.practice_project}</p>
              <div className="flex flex-wrap gap-2"><span className="text-xs text-muted-foreground">Learning resources:</span>
                {[['YouTube', `https://www.youtube.com/results?search_query=${q(i.search_query)}`], ['Coursera', `https://www.coursera.org/search?query=${q(i.search_query)}`], ['freeCodeCamp', `https://www.freecodecamp.org/news/search/?query=${q(i.search_query)}`], ['roadmap.sh', 'https://roadmap.sh']].map(([n, u]) => (
                  <a key={n} href={u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">{n}<ExternalLink className="size-3" /></a>))}
              </div></CardContent></Card>
        ))}
      </div>}
    </div>
  )
}
