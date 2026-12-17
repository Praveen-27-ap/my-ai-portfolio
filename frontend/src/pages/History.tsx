import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { History as H } from 'lucide-react'
import { toast } from 'sonner'
import { api, type AnalysisRow } from '@/lib/api'
import { ConfirmDelete, Empty, ErrorBox, PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export default function History() {
  const [rows, setRows] = useState<AnalysisRow[] | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { setError(''); api<AnalysisRow[]>('/analyses').then(setRows).catch((e) => setError(e.message)) }, [])
  useEffect(load, [load])
  return (
    <div>
      <PageHeader title="History" subtitle="Every analysis you have run." />
      <ErrorBox message={error} onRetry={load} />
      {!rows && !error && <Skeleton className="h-40" />}
      {rows?.length === 0 && <Empty icon={H} title="No analyses yet"><p>Your reports will appear here.</p><Button asChild className="mt-3"><Link to="/app/analyze">Analyze a resume</Link></Button></Empty>}
      <div className="space-y-3">{rows?.map((r) => (
        <Card key={r.id} data-testid="history-row" className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1 basis-48"><p className="flex flex-wrap items-center gap-2 font-medium">{r.job_title || 'Untitled role'}{r.is_demo && <Badge variant="amber">Demo sample</Badge>}</p><p className="break-words text-xs text-muted-foreground">{[r.company, r.filename, new Date(r.created_at).toLocaleString()].filter(Boolean).join(' - ')}</p></div>
          <Badge variant={r.score >= 70 ? 'green' : r.score >= 50 ? 'amber' : 'red'}>{r.score}/100</Badge>
          <Button asChild size="sm" variant="outline"><Link to={`/app/results/${r.id}`}>View</Link></Button>
          <ConfirmDelete title="Delete this analysis?" description="The report, its stored resume text and its improvements will be permanently removed." onConfirm={async () => { await api(`/analyses/${r.id}`, 'DELETE'); toast.success('Analysis deleted'); load() }} />
        </Card>))}</div>
    </div>
  )
}
