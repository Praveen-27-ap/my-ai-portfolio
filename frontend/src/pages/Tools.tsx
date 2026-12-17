import { useState } from 'react'
import { Loader2, Send, Wand2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Consent, CopyDownload, ErrorBox, PageHeader, ResumeSource, SampleTag, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type Out = { demo: boolean; data: any }
type Spec = { id: string; label: string; resume?: boolean; jd?: boolean; text?: string; format: (d: any) => string }
const specs: Spec[] = [
  { id: 'cover-letter', label: 'Cover letter', resume: true, jd: true, format: (d) => d.letter },
  { id: 'interview-questions', label: 'Interview questions', resume: true, jd: true, format: (d) => d.questions.map((q: any, i: number) => `${i + 1}. [${q.category}] ${q.question}\n   Tip: ${q.tip}`).join('\n\n') },
  { id: 'grammar', label: 'Grammar check', text: 'Text to check', format: (d) => [d.summary, ...d.issues.map((x: any) => `- "${x.original}"\n  Suggested: "${x.suggestion}"\n  ${x.reason}`)].join('\n\n') },
  { id: 'keywords', label: 'Keyword extractor', text: 'Job description or other text', format: (d) => [['Technical', d.technical], ['Tools', d.tools], ['Soft skills', d.soft], ['Domain', d.domain]].map(([k, v]: any) => `${k}: ${v.join(', ') || '-'}`).join('\n') },
  { id: 'linkedin', label: 'LinkedIn improver', resume: true, text: 'Current headline / About section (optional)', format: (d) => `Headlines\n${d.headlines.map((h: string) => '- ' + h).join('\n')}\n\nAbout\n${d.about}\n\nTips\n${d.tips.map((t: string) => '- ' + t).join('\n')}` },
]

function Tool({ s }: { s: Spec }) {
  const { resume } = useApp()
  const can = useCanSend()
  const [jd, setJd] = useState(''); const [text, setText] = useState('')
  const [out, setOut] = useState<Out | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true); setError(''); setOut(null)
    try { setOut(await api<Out>(`/ai/${s.id}`, 'POST', { resume_text: s.resume ? resume : '', jd: s.jd ? jd : '', text, consent: can })) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  return (
    <Card><CardContent className="space-y-4 pt-5">
      {s.resume && <ResumeSource />}
      {s.jd && <label className="block text-sm font-medium">Job description{s.id === 'interview-questions' && ' (optional)'}<Textarea className="mt-2" value={jd} onChange={(e) => setJd(e.target.value)} /></label>}
      {s.text && <label className="block text-sm font-medium">{s.text}<Textarea className="mt-2" data-testid={`text-${s.id}`} value={text} onChange={(e) => setText(e.target.value)} /></label>}
      <Consent />
      <Button data-testid={`run-${s.id}`} disabled={!can || busy} onClick={run}>{busy ? <Loader2 className="animate-spin" /> : <Wand2 />}Generate</Button>
      <ErrorBox message={error} />
      {busy && <Skeleton className="h-32" />}
      {out && <div data-testid={`out-${s.id}`} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">{out.demo ? <SampleTag /> : <span className="text-xs text-muted-foreground">AI generated. Review before use.</span>}<CopyDownload text={s.format(out.data)} name={`${s.id}${out.demo ? '-DEMO' : ''}.txt`} /></div>
        <pre className="whitespace-pre-wrap break-words rounded-xl bg-muted p-4 font-sans text-sm">{s.format(out.data)}</pre>
      </div>}
    </CardContent></Card>
  )
}

type Msg = { role: 'user' | 'assistant'; content: string; demo?: boolean }
function Chat() {
  const { resume } = useApp()
  const can = useCanSend()
  const [msgs, setMsgs] = useState<Msg[]>([]); const [input, setInput] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || busy || !can) return
    const next: Msg[] = [...msgs, { role: 'user', content: input.trim() }]
    setBusy(true); setError('')
    try {
      const r = await api<Out>('/ai/chat', 'POST', { resume_text: resume, messages: next.map(({ role, content }) => ({ role, content })), consent: can })
      setMsgs([...next, { role: 'assistant', content: r.data.reply, demo: r.demo }]); setInput('')
    } catch (x) { setError((x as Error).message) }
    setBusy(false)
  }
  const transcript = msgs.map((m) => `${m.role === 'user' ? 'You' : m.demo ? 'Assistant (demo sample)' : 'Assistant'}: ${m.content}`).join('\n\n')
  return (
    <Card><CardContent className="space-y-4 pt-5">
      <ResumeSource />
      <div className="max-h-96 space-y-3 overflow-y-auto" aria-live="polite">
        {msgs.length === 0 && <p className="text-sm text-muted-foreground">Ask something like "How can I make my projects section stronger?"</p>}
        {msgs.map((m, i) => <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-3 text-sm ${m.role === 'user' ? 'ml-auto bg-brand text-white' : 'bg-muted'}`}>{m.demo && <div className="mb-2"><SampleTag /></div>}{m.content}</div>)}
      </div>
      <Consent />
      <ErrorBox message={error} />
      <form onSubmit={send} className="flex gap-2"><Input data-testid="chat-input" aria-label="Message" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask the assistant" /><Button type="submit" data-testid="chat-send" disabled={!can || busy || !input.trim()} aria-label="Send">{busy ? <Loader2 className="animate-spin" /> : <Send />}</Button></form>
      {msgs.length > 0 && <CopyDownload text={transcript} name="resume-chat.txt" />}
    </CardContent></Card>
  )
}

export default function Tools() {
  return (
    <div>
      <PageHeader title="AI tools" subtitle="Writing help grounded in your own resume text." />
      <Tabs defaultValue="cover-letter">
        <TabsList>{specs.map((s) => <TabsTrigger key={s.id} value={s.id}>{s.label}</TabsTrigger>)}<TabsTrigger value="chat">Improvement assistant</TabsTrigger></TabsList>
        {specs.map((s) => <TabsContent key={s.id} value={s.id}><Tool s={s} /></TabsContent>)}
        <TabsContent value="chat"><Chat /></TabsContent>
      </Tabs>
    </div>
  )
}
