import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Loader2, RefreshCw, ScanSearch, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { api, uploadResume, type Analysis, type Parsed } from '@/lib/api'
import { Consent, ErrorBox, PageHeader, useApp, useCanSend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'

const SAMPLE = `We are hiring a Backend Engineer to build and maintain REST APIs.

Requirements
- Strong Python and FastAPI experience
- SQL and PostgreSQL
- Docker and Git
- Automated testing and code review

Nice to have
- AWS
- CI/CD pipelines
- React`
const cats = ['Software engineering', 'Data & analytics', 'AI / ML', 'DevOps & cloud', 'Product', 'Design', 'Marketing', 'Finance', 'Other']

export default function Analyze() {
  const nav = useNavigate()
  const { setResume } = useApp()
  const can = useCanSend()
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [file, setFile] = useState<Parsed | null>(null)
  const [fileError, setFileError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [job, setJob] = useState({ jd: '', job_title: '', company: '', category: '' })
  const set = (k: keyof typeof job) => (e: { target: { value: string } }) => setJob({ ...job, [k]: e.target.value })

  async function take(f?: File) {
    if (!f || progress !== null) return
    setFileError('')
    if (!/\.(pdf|docx)$/i.test(f.name)) return setFileError('Only PDF and DOCX files are supported.')
    if (f.size > 5 * 1024 * 1024) return setFileError('File is larger than the 5 MB limit.')
    setProgress(0)
    try { const p = await uploadResume(f, setProgress); setFile(p); setResume(p.text); toast.success('Resume read successfully') }
    catch (e) { setFileError((e as Error).message) }
    finally { setProgress(null) }
  }
  async function run() {
    if (!file) return
    setBusy(true); setError('')
    try {
      const a = await api<Analysis>('/analyze', 'POST', { ...job, resume_text: file.text, filename: file.filename, consent: can })
      nav(`/app/results/${a.id}`)
    } catch (e) { setError((e as Error).message); setBusy(false) }
  }
  const jdOk = job.jd.trim().length >= 30
  return (
    <div>
      <PageHeader title="Analyze your resume" subtitle="Upload a resume, add the job description, get a match report." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>1. Resume</CardTitle></CardHeader><CardContent className="space-y-3">
          <input ref={input} data-testid="file-input" type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
          {progress !== null ? (
            <div className="rounded-xl border p-6"><p className="mb-2 flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" />Uploading and reading text...</p>
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-brand transition-all" style={{ width: `${Math.max(progress, 8)}%` }} /></div></div>
          ) : file ? (
            <div data-testid="file-preview">
              <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
                <FileText className="text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{file.filename}</p><p className="text-xs text-muted-foreground">{file.pages} page{file.pages > 1 ? 's' : ''} - {file.words} words</p></div>
                <Button size="sm" variant="outline" onClick={() => input.current?.click()}><RefreshCw />Replace</Button>
                <Button size="sm" variant="outline" onClick={() => { setFile(null); setResume('') }}><Trash2 />Remove</Button>
              </div>
              <p className="mb-1 mt-3 text-xs font-medium text-muted-foreground">Extracted text preview</p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs">{file.text}</pre>
            </div>
          ) : (
            <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]) }}
              data-testid="dropzone" className={`flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${drag ? 'border-primary bg-primary/10' : 'hover:bg-muted'}`}>
              <UploadCloud className="size-10 text-primary" /><span className="font-medium">Drop your resume here, or click to browse</span><span className="text-xs text-muted-foreground">PDF or DOCX, up to 5 MB. The file itself is not stored.</span>
            </button>
          )}
          <ErrorBox message={fileError} />
        </CardContent></Card>
        <Card><CardHeader><CardTitle>2. Job description</CardTitle></CardHeader><CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">Job title<Input className="mt-1" value={job.job_title} onChange={set('job_title')} placeholder="Backend Engineer" /></label>
            <label className="text-xs font-medium">Company<Input className="mt-1" value={job.company} onChange={set('company')} placeholder="Acme" /></label>
          </div>
          <label className="block text-xs font-medium">Category<Select className="mt-1" value={job.category} onChange={set('category')}><option value="">Select...</option>{cats.map((c) => <option key={c}>{c}</option>)}</Select></label>
          <label className="block text-xs font-medium">Description<Textarea data-testid="jd" className="mt-1 min-h-44" value={job.jd} onChange={set('jd')} placeholder="Paste the full job description (at least 30 characters)" /></label>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setJob({ jd: SAMPLE, job_title: 'Backend Engineer', company: 'Example Corp', category: 'Software engineering' })}>Use sample JD</Button>
            <Button size="sm" variant="ghost" onClick={() => setJob({ jd: '', job_title: '', company: '', category: '' })}>Clear</Button>
          </div>
        </CardContent></Card>
      </div>
      <div className="mt-5 space-y-3">
        <Consent />
        <ErrorBox message={error} onRetry={run} />
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" data-testid="analyze-btn" disabled={!file || !jdOk || !can || busy} onClick={run}>{busy ? <Loader2 className="animate-spin" /> : <ScanSearch />}{busy ? 'Analyzing...' : 'Analyze match'}</Button>
          <span className="text-xs text-muted-foreground">{!file ? 'Upload a resume to continue.' : !jdOk ? 'Add a job description to continue.' : !can ? 'Tick the consent box to continue.' : ''}</span>
        </div>
      </div>
    </div>
  )
}
