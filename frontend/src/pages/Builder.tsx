import { useEffect, useState } from 'react'
import { Download, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, apiBlob, saveBlob } from '@/lib/api'
import { ConfirmDelete, ErrorBox, PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'

type Edu = { degree: string; institution: string; dates: string; details: string }
type Exp = { title: string; company: string; dates: string; bullets: string }
type Proj = { name: string; tech: string; bullets: string }
type Doc = { name: string; headline: string; email: string; phone: string; location: string; links: string; summary: string; skills: string; education: Edu[]; experience: Exp[]; projects: Proj[]; certifications: string; achievements: string; languages: string }
type Version = { id: number; name: string; template: string; data: Doc; updated_at: string }
const blank: Doc = { name: '', headline: '', email: '', phone: '', location: '', links: '', summary: '', skills: '', education: [], experience: [], projects: [], certifications: '', achievements: '', languages: '' }
const styles: Record<string, { font: string; color: string; align: 'left' | 'center'; size: number }> = {
  modern: { font: 'system-ui, sans-serif', color: '#5b3fd6', align: 'left', size: 12 },
  classic: { font: 'Georgia, serif', color: '#111827', align: 'center', size: 12 },
  compact: { font: 'system-ui, sans-serif', color: '#1e3a8a', align: 'left', size: 10.5 },
}

function Preview({ d, t }: { d: Doc; t: string }) {
  const s = styles[t]
  const head = (x: string) => <h3 style={{ color: s.color, borderBottom: `1px solid ${s.color}`, fontWeight: 700, marginTop: 14, marginBottom: 5, textTransform: 'uppercase', fontSize: s.size + 1 }}>{x}</h3>
  const bul = (x: string) => <ul style={{ listStyle: 'disc', paddingLeft: 18 }}>{x.split('\n').map((l) => l.trim().replace(/^[•\-* ]+/, '')).filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}</ul>
  const join = (...x: string[]) => x.filter((v) => v.trim()).join(' | ')
  return (
    <div data-testid="preview" className="min-h-[30rem] break-words rounded-xl border bg-white p-6 text-gray-900 shadow-inner sm:p-8" style={{ fontFamily: s.font, fontSize: s.size, lineHeight: 1.45 }}>
      <div style={{ textAlign: s.align }}><div style={{ color: s.color, fontSize: s.size + 12, fontWeight: 700 }}>{d.name || 'Your Name'}</div><div>{d.headline}</div><div>{join(d.email, d.phone, d.location)}</div><div>{d.links}</div></div>
      {d.summary.trim() && <>{head('Summary')}<p style={{ whiteSpace: 'pre-wrap' }}>{d.summary}</p></>}
      {d.skills.trim() && <>{head('Skills')}<p style={{ whiteSpace: 'pre-wrap' }}>{d.skills}</p></>}
      {d.experience.length > 0 && <>{head('Experience')}{d.experience.map((e, i) => <div key={i}><b>{join(e.title, e.company, e.dates)}</b>{bul(e.bullets)}</div>)}</>}
      {d.projects.length > 0 && <>{head('Projects')}{d.projects.map((e, i) => <div key={i}><b>{join(e.name, e.tech)}</b>{bul(e.bullets)}</div>)}</>}
      {d.education.length > 0 && <>{head('Education')}{d.education.map((e, i) => <div key={i}><b>{join(e.degree, e.institution, e.dates)}</b><p>{e.details}</p></div>)}</>}
      {d.certifications.trim() && <>{head('Certifications')}{bul(d.certifications)}</>}
      {d.achievements.trim() && <>{head('Achievements')}{bul(d.achievements)}</>}
      {d.languages.trim() && <>{head('Languages')}<p>{d.languages}</p></>}
    </div>
  )
}

export default function Builder() {
  const [d, setD] = useState<Doc>(blank)
  const [template, setTemplate] = useState('modern')
  const [name, setName] = useState('My resume')
  const [id, setId] = useState<number | null>(null)
  const [versions, setVersions] = useState<Version[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => api<Version[]>('/versions').then(setVersions).catch((e) => setError(e.message))
  useEffect(() => {
    load()
    api<{ name: string; target_role: string; location: string }>('/profile').then((p) => setD((x) => (x.name ? x : { ...x, name: p.name, headline: p.target_role, location: p.location }))).catch(() => {})
  }, [])
  const field = (k: keyof Doc, label: string, area = false) => (
    <label className="block text-xs font-medium">{label}
      {area ? <Textarea className="mt-1 min-h-20" value={d[k] as string} onChange={(e) => setD({ ...d, [k]: e.target.value })} /> : <Input className="mt-1" data-testid={`f-${k}`} value={d[k] as string} onChange={(e) => setD({ ...d, [k]: e.target.value })} />}
    </label>
  )
  function list<K extends 'education' | 'experience' | 'projects'>(k: K, title: string, empty: Doc[K][number], fields: [string, string, boolean?][]) {
    const items = d[k] as Record<string, string>[]
    const set = (v: Record<string, string>[]) => setD({ ...d, [k]: v })
    return (
      <Card><CardHeader className="flex-row items-center justify-between"><CardTitle>{title}</CardTitle><Button size="sm" variant="outline" onClick={() => set([...items, { ...empty }])}><Plus />Add</Button></CardHeader>
        <CardContent className="space-y-3">{items.length === 0 && <p className="text-xs text-muted-foreground">Nothing added yet.</p>}
          {items.map((it, i) => <div key={i} className="space-y-2 rounded-xl border p-3">
            {fields.map(([f, label, area]) => <label key={f} className="block text-xs font-medium">{label}{area
              ? <Textarea className="mt-1 min-h-20" value={it[f]} onChange={(e) => set(items.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} />
              : <Input className="mt-1" value={it[f]} onChange={(e) => set(items.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} />}</label>)}
            <Button size="sm" variant="ghost" onClick={() => set(items.filter((_, j) => j !== i))}><Trash2 />Remove</Button>
          </div>)}</CardContent></Card>
    )
  }
  async function save(asNew: boolean) {
    if (!name.trim()) return void toast.error('Give this version a name.')
    try {
      const body = { name, template, data: d }
      const v = id && !asNew ? await api<Version>(`/versions/${id}`, 'PUT', body) : await api<Version>('/versions', 'POST', body)
      setId(v.id); toast.success('Version saved'); load()
    } catch (e) { toast.error((e as Error).message) }
  }
  async function download() {
    setBusy(true); setError('')
    try { saveBlob(await apiBlob('/builder/pdf', { template, data: d }), `${(d.name || 'resume').replace(/[^\p{L}\p{N}]+/gu, '_')}.pdf`) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  return (
    <div>
      <PageHeader title="Resume builder" subtitle="Single-column templates. PDFs contain selectable text.">
        <Button data-testid="download-pdf" onClick={download} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Download />}Download PDF</Button>
      </PageHeader>
      <ErrorBox message={error} />
      <div className="mt-3 grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Card><CardHeader><CardTitle>Versions</CardTitle></CardHeader><CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">Version name<Input className="mt-1" data-testid="version-name" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="text-xs font-medium">Template<Select className="mt-1" data-testid="template" value={template} onChange={(e) => setTemplate(e.target.value)}><option value="modern">Modern</option><option value="classic">Classic</option><option value="compact">Compact</option></Select></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" data-testid="save-version" onClick={() => save(false)}><Save />{id ? 'Save changes' : 'Save version'}</Button>
              {id && <><Button size="sm" variant="outline" onClick={() => save(true)}>Save as new</Button><Button size="sm" variant="ghost" onClick={() => { setId(null); setD(blank); setName('My resume') }}>New blank</Button></>}
            </div>
            <ul className="space-y-2">{versions.map((v) => (
              <li key={v.id} data-testid="version-row" className="flex items-center gap-2 rounded-lg border p-2 text-sm"><span className="min-w-0 flex-1 truncate">{v.name}{v.id === id && ' (open)'}</span>
                <Button size="sm" variant="outline" onClick={() => { setId(v.id); setName(v.name); setTemplate(v.template); setD({ ...blank, ...v.data }) }}>Open</Button>
                <ConfirmDelete title={`Delete "${v.name}"?`} description="This saved version will be permanently removed." onConfirm={async () => { await api(`/versions/${v.id}`, 'DELETE'); if (v.id === id) setId(null); load() }} /></li>
            ))}</ul>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Personal details</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">
            {field('name', 'Full name')}{field('headline', 'Headline')}{field('email', 'Email')}{field('phone', 'Phone')}{field('location', 'Location')}{field('links', 'Links')}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Summary and skills</CardTitle></CardHeader><CardContent className="space-y-3">{field('summary', 'Professional summary', true)}{field('skills', 'Skills', true)}</CardContent></Card>
          {list('experience', 'Experience', { title: '', company: '', dates: '', bullets: '' }, [['title', 'Job title'], ['company', 'Company'], ['dates', 'Dates'], ['bullets', 'Bullets (one per line)', true]])}
          {list('projects', 'Projects', { name: '', tech: '', bullets: '' }, [['name', 'Project name'], ['tech', 'Technologies'], ['bullets', 'Bullets (one per line)', true]])}
          {list('education', 'Education', { degree: '', institution: '', dates: '', details: '' }, [['degree', 'Degree'], ['institution', 'Institution'], ['dates', 'Dates'], ['details', 'Details', true]])}
          <Card><CardHeader><CardTitle>More</CardTitle></CardHeader><CardContent className="space-y-3">{field('certifications', 'Certifications (one per line)', true)}{field('achievements', 'Achievements (one per line)', true)}{field('languages', 'Languages')}</CardContent></Card>
        </div>
        <div className="min-w-0"><div className="lg:sticky lg:top-4"><p className="mb-2 text-xs font-medium text-muted-foreground">Live preview (the PDF may paginate slightly differently)</p><Preview d={d} t={template} /></div></div>
      </div>
    </div>
  )
}
