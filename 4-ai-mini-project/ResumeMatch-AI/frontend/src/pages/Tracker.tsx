import { useCallback, useEffect, useState } from 'react'
import { Briefcase, ExternalLink, Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { api, type Application } from '@/lib/api'
import { ConfirmDelete, Empty, ErrorBox, PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

const statuses = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected']
const blank = { company: '', role: '', status: 'Saved', applied_on: '', link: '', notes: '' }
export default function Tracker() {
  const [rows, setRows] = useState<Application[] | null>(null)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState<(typeof blank & { id?: number }) | null>(null)
  const [filter, setFilter] = useState('All')
  const load = useCallback(() => { setError(''); api<Application[]>('/applications').then(setRows).catch((e) => setError(e.message)) }, [])
  useEffect(load, [load])
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!edit) return
    if (!edit.company.trim() || !edit.role.trim()) return void toast.error('Company and role are required.')
    try {
      const { id, ...body } = edit
      await api(id ? `/applications/${id}` : '/applications', id ? 'PUT' : 'POST', body)
      setEdit(null); toast.success('Application saved'); load()
    } catch (x) { toast.error((x as Error).message) }
  }
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setEdit({ ...edit!, [k]: e.target.value })
  async function status(a: Application, s: string) {
    const { id, ...rest } = a
    try { await api(`/applications/${id}`, 'PUT', { ...rest, status: s }); load() } catch (x) { toast.error((x as Error).message) }
  }
  const shown = rows?.filter((r) => filter === 'All' || r.status === filter)
  return (
    <div>
      <PageHeader title="Application tracker" subtitle="Track the roles you are going after."><Button data-testid="add-app" onClick={() => setEdit({ ...blank })}><Plus />Add application</Button></PageHeader>
      <ErrorBox message={error} onRetry={load} />
      {!rows && !error && <Skeleton className="h-40" />}
      {rows?.length === 0 && <Empty icon={Briefcase} title="No applications yet"><p>Add the first role you want to track.</p></Empty>}
      {!!rows?.length && <>
        <label className="mb-3 flex items-center gap-2 text-xs font-medium">Filter<Select className="h-8 w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>{['All', ...statuses].map((s) => <option key={s}>{s}</option>)}</Select></label>
        <div className="space-y-3">{shown!.map((a) => (
          <Card key={a.id} data-testid="app-row" className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1 basis-48"><p className="font-medium">{a.role}</p><p className="text-xs text-muted-foreground">{a.company}{a.applied_on && ` - ${a.applied_on}`}</p>
              {a.notes && <p className="mt-1 whitespace-pre-wrap break-words text-xs">{a.notes}</p>}
              {/^https?:\/\//i.test(a.link) && <a className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline" href={a.link} target="_blank" rel="noreferrer">Job posting<ExternalLink className="size-3" /></a>}</div>
            <Select aria-label={`Status for ${a.role}`} className="h-8 w-auto text-xs" value={a.status} onChange={(e) => status(a, e.target.value)}>{statuses.map((s) => <option key={s}>{s}</option>)}</Select>
            <Button size="sm" variant="outline" onClick={() => setEdit(a)}><Pencil />Edit</Button>
            <ConfirmDelete title="Delete application?" description={`${a.role} at ${a.company} will be permanently removed.`} onConfirm={async () => { await api(`/applications/${a.id}`, 'DELETE'); load() }} />
          </Card>))}
          {shown!.length === 0 && <p className="text-sm text-muted-foreground">No applications with this status.</p>}</div>
      </>}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Edit application' : 'Add application'}>
        {edit && <form onSubmit={save} className="space-y-3">
          <label className="block text-xs font-medium">Company *<Input className="mt-1" data-testid="app-company" value={edit.company} onChange={set('company')} /></label>
          <label className="block text-xs font-medium">Role *<Input className="mt-1" data-testid="app-role" value={edit.role} onChange={set('role')} /></label>
          <label className="block text-xs font-medium">Status<Select className="mt-1" value={edit.status} onChange={set('status')}>{statuses.map((s) => <option key={s}>{s}</option>)}</Select></label>
          <label className="block text-xs font-medium">Date applied<Input className="mt-1" type="date" value={edit.applied_on} onChange={set('applied_on')} /></label>
          <label className="block text-xs font-medium">Link<Input className="mt-1" value={edit.link} onChange={set('link')} placeholder="https://" /></label>
          <label className="block text-xs font-medium">Notes<Textarea className="mt-1 min-h-20" value={edit.notes} onChange={set('notes')} /></label>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" data-testid="save-app">Save</Button></div>
        </form>}
      </Dialog>
    </div>
  )
}
