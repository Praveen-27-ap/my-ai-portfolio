import { useState } from 'react'
import { Loader2, Mic } from 'lucide-react'
import { api } from '@/lib/api'
import { Consent, CopyDownload, ErrorBox, PageHeader, ResumeSource, SampleTag, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

type Ev = { demo: boolean; data: { score: number; feedback: string; strengths: string[]; improvements: string[]; sample_answer: string } }
export default function Mock() {
  const { resume } = useApp()
  const can = useCanSend()
  const [role, setRole] = useState(''); const [qs, setQs] = useState<string[]>([]); const [demoQ, setDemoQ] = useState(false)
  const [i, setI] = useState(0); const [answers, setAnswers] = useState<Record<number, string>>({}); const [evals, setEvals] = useState<Record<number, Ev>>({})
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  async function start() {
    setBusy(true); setError('')
    try {
      const r = await api<{ demo: boolean; data: { questions: string[] } }>('/ai/mock-questions', 'POST', { resume_text: resume, jd: role, consent: can })
      if (!r.data.questions.length) throw new Error('No questions were returned. Try again.')
      setQs(r.data.questions); setDemoQ(r.demo); setI(0); setAnswers({}); setEvals({})
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  async function evaluate() {
    setBusy(true); setError('')
    try { const r = await api<Ev>('/ai/mock-evaluate', 'POST', { question: qs[i], text: answers[i], jd: role, consent: can }); setEvals({ ...evals, [i]: r }) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const ev = evals[i]
  return (
    <div className="space-y-5">
      <PageHeader title="Mock interview" subtitle="Answer questions for your target role and get feedback on each answer." />
      <Card><CardContent className="space-y-4 pt-5"><ResumeSource />
        <label className="block text-sm font-medium">Target role or job description (optional)<Input className="mt-2" value={role} onChange={(e) => setRole(e.target.value)} /></label>
        <Consent />
        <Button data-testid="run-mock" disabled={!can || busy} onClick={start}>{busy && !qs.length ? <Loader2 className="animate-spin" /> : <Mic />}{qs.length ? 'Restart interview' : 'Start interview'}</Button>
        <ErrorBox message={error} /></CardContent></Card>
      {qs.length > 0 && <Card><CardHeader>{demoQ && <div><SampleTag /></div>}<p className="text-xs text-muted-foreground">Question {i + 1} of {qs.length}</p><CardTitle>{qs[i]}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Textarea aria-label="Your answer" data-testid="mock-answer" className="min-h-36" value={answers[i] ?? ''} onChange={(e) => setAnswers({ ...answers, [i]: e.target.value })} placeholder="Type your answer" />
          <div className="flex flex-wrap gap-2">
            <Button data-testid="run-eval" disabled={!can || busy || !answers[i]?.trim()} onClick={evaluate}>{busy && <Loader2 className="animate-spin" />}Evaluate answer</Button>
            <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button>
            <Button variant="outline" disabled={i === qs.length - 1} onClick={() => setI(i + 1)}>Next</Button>
          </div>
          {ev && <div className="space-y-3 rounded-xl bg-muted p-4 text-sm" data-testid="out-eval">
            <div className="flex flex-wrap items-center gap-2"><Badge variant="blue">{ev.data.score}/10</Badge>{ev.demo && <SampleTag />}</div>
            <p>{ev.data.feedback}</p>
            <div><b>Strengths</b><ul className="list-disc pl-5">{ev.data.strengths.map((s, k) => <li key={k}>{s}</li>)}</ul></div>
            <div><b>To improve</b><ul className="list-disc pl-5">{ev.data.improvements.map((s, k) => <li key={k}>{s}</li>)}</ul></div>
            <div><b>Sample answer</b><p className="mt-1">{ev.data.sample_answer}</p></div>
            <CopyDownload name="interview-feedback.txt" text={`Q: ${qs[i]}\nA: ${answers[i]}\n\nScore: ${ev.data.score}/10\n${ev.data.feedback}\n\nSample answer:\n${ev.data.sample_answer}`} />
          </div>}
        </CardContent></Card>}
    </div>
  )
}
