import { useEffect, useState } from 'react'
import { Moon, Save, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { api, session } from '@/lib/api'
import { ConfirmDelete, PageHeader, useApp } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export default function Settings() {
  const { dark, toggleDark, setResume, setConsent } = useApp()
  const [p, setP] = useState({ name: '', target_role: '', location: '' })
  useEffect(() => { api<typeof p>('/profile').then(setP).catch((e) => toast.error(e.message)) }, [])
  async function save() {
    try { await api('/profile', 'PUT', p); toast.success('Profile saved') } catch (e) { toast.error((e as Error).message) }
  }
  const f = (k: keyof typeof p, label: string) => <label className="block text-xs font-medium">{label}<Input className="mt-1" data-testid={`profile-${k}`} value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} /></label>
  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Settings" />
      <Card><CardHeader><CardTitle>Profile</CardTitle><CardDescription>Used to pre-fill the resume builder.</CardDescription></CardHeader><CardContent className="space-y-3">
        {f('name', 'Name')}{f('target_role', 'Target role')}{f('location', 'Location')}
        <Button data-testid="save-profile" onClick={save}><Save />Save profile</Button></CardContent></Card>
      <Card><CardHeader><CardTitle>Appearance</CardTitle></CardHeader><CardContent>
        <Button variant="outline" data-testid="theme-toggle" onClick={toggleDark}>{dark ? <><Sun />Use light theme</> : <><Moon />Use dark theme</>}</Button></CardContent></Card>
      <Card><CardHeader><CardTitle>Your data</CardTitle><CardDescription>Permanently removes all analyses, saved resume versions, applications and your profile.</CardDescription></CardHeader><CardContent>
        <ConfirmDelete label="Delete all data" title="Delete all data?" description="This cannot be undone." onConfirm={async () => {
          await api('/data', 'DELETE'); setResume(''); session.set('resume', ''); setConsent(false); setP({ name: '', target_role: '', location: '' }); toast.success('All data deleted')
        }} /></CardContent></Card>
    </div>
  )
}
