import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react'
import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from 'recharts'
import { api, type Analysis } from '@/lib/api'
import { ErrorBox, PageHeader, SampleTag, ScoreRing } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

const Chips = ({ items, variant }: { items: string[]; variant: 'green' | 'red' | 'blue' }) => items.length
  ? <div className="flex flex-wrap gap-2">{items.map((s) => <Badge key={s} variant={variant}>{s}</Badge>)}</div>
  : <p className="text-sm text-muted-foreground">None found.</p>
const List = ({ items }: { items: string[] }) => items.length
  ? <ul className="list-disc space-y-1.5 pl-5 text-sm">{items.map((s, i) => <li key={i}>{s}</li>)}</ul>
  : <p className="text-sm text-muted-foreground">None found.</p>
const Box = ({ title, children }: { title: string; children: React.ReactNode }) => <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent>{children}</CardContent></Card>

export default function Results() {
  const { id } = useParams()
  const [a, setA] = useState<Analysis | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { setError(''); api<Analysis>(`/analyses/${id}`).then(setA).catch((e) => setError(e.message)) }, [id])
  useEffect(load, [load])
  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!a) return <div className="space-y-4"><Skeleton className="h-64" /><Skeleton className="h-48" /></div>
  const r = a.result
  return (
    <div className="space-y-5">
      <PageHeader title={`Match report: ${a.job_title || 'Untitled role'}`} subtitle={[a.company, a.filename, new Date(a.created_at).toLocaleString()].filter(Boolean).join(' - ')}>
        <Button asChild><Link to={`/app/improvements/${a.id}`}><Sparkles />Get improvements</Link></Button>
      </PageHeader>
      {a.is_demo && <div className="flex flex-wrap items-center gap-2 text-sm"><SampleTag /><span className="text-muted-foreground">This report is computed from a built-in sample resume, not the file you uploaded.</span></div>}
      <Card><CardContent className="flex flex-col items-center gap-6 pt-5 md:flex-row">
        <ScoreRing score={r.score} />
        <div className="min-w-0 flex-1 space-y-3">
          <h2 className="font-semibold">How this score is calculated</h2>
          <code className="block break-words rounded-xl bg-muted p-3 text-xs" data-testid="formula">{r.formula} = {r.score}</code>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-1">Category</th><th>Weight</th><th>Score</th><th>Points</th></tr></thead>
            <tbody>{r.categories.map((c) => <tr key={c.key} className="border-t"><td className="py-1.5">{c.label}</td><td>{c.weight}%</td><td>{c.applicable ? `${c.score}%` : 'n/a'}</td><td>{c.points}</td></tr>)}</tbody></table></div>
          <p className="flex gap-2 text-xs text-muted-foreground"><Info className="size-4 shrink-0" />This is an estimate based on term matching and simple structure checks. It does not predict the output of any real applicant tracking system or your chances of being hired.</p>
        </div>
      </CardContent></Card>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {r.categories.map((c) => (
          <Card key={c.key} className="p-3 text-center" data-testid="category-chart">
            <div className="relative h-28"><ResponsiveContainer width="100%" height="100%">
              <RadialBarChart data={[{ value: c.score }]} innerRadius="72%" outerRadius="100%" startAngle={90} endAngle={-270}>
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar dataKey="value" cornerRadius={8} fill="#7c3aed" background={{ fill: 'var(--muted)' }} />
              </RadialBarChart></ResponsiveContainer>
              <span className="absolute inset-0 grid place-content-center text-lg font-bold">{c.applicable ? `${c.score}%` : 'n/a'}</span></div>
            <p className="mt-1 text-xs font-medium">{c.label}</p><p className="text-[11px] text-muted-foreground">{c.detail}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Box title="Matching skills"><Chips items={r.matching_skills} variant="green" /></Box>
        <Box title="Missing skills"><Chips items={r.missing_skills} variant="red" /></Box>
        <Box title="Additional skills"><Chips items={r.additional_skills} variant="blue" /></Box>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Box title="Keywords present"><Chips items={r.keywords_present} variant="green" /></Box>
        <Box title="Keywords absent"><Chips items={r.keywords_absent} variant="red" /></Box>
        <Box title="Strengths"><List items={r.strengths} /></Box>
        <Box title="Weaknesses"><List items={r.weaknesses} /></Box>
        <Box title="ATS tips"><List items={r.ats_tips} /></Box>
        <Box title="Structure checks"><ul className="space-y-1.5 text-sm">{Object.entries(r.checks).map(([k, ok]) => <li key={k} className="flex items-center gap-2">{ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <XCircle className="size-4 text-red-600" />}{k}<span className="sr-only">{ok ? 'passed' : 'failed'}</span></li>)}</ul></Box>
      </div>
      <h2 className="pt-2 text-lg font-semibold">Extracted from the resume</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Box title="Education"><List items={r.education.map((e) => [e.degree, e.institution, e.dates].filter(Boolean).join(' - '))} /></Box>
        <Box title="Experience">{r.experience.length ? <div className="space-y-3 text-sm">{r.experience.map((e, i) => <div key={i}><p className="font-medium">{[e.title, e.company, e.dates].filter(Boolean).join(' - ')}</p><List items={e.highlights} /></div>)}</div> : <List items={[]} />}</Box>
        <Box title="Projects"><List items={r.projects.map((p) => `${p.name}: ${p.description}`)} /></Box>
        <Box title="Certifications"><List items={r.certifications} /></Box>
        <Box title="Achievements"><List items={r.achievements} /></Box>
      </div>
    </div>
  )
}
