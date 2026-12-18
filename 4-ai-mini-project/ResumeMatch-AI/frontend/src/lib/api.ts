export type Category = { key: string; label: string; weight: number; score: number; points: number; detail: string; applicable: boolean }
export type Result = {
  score: number; formula: string; categories: Category[]; demo: boolean
  matching_skills: string[]; missing_skills: string[]; additional_skills: string[]
  keywords_present: string[]; keywords_absent: string[]; checks: Record<string, boolean>
  education: { degree: string; institution: string; dates: string }[]
  experience: { title: string; company: string; dates: string; highlights: string[] }[]
  projects: { name: string; description: string }[]
  certifications: string[]; achievements: string[]; strengths: string[]; weaknesses: string[]; ats_tips: string[]
}
export type Improvements = {
  demo: boolean; summary: string; bullets: { before: string; after: string; why: string }[]
  projects: { name: string; suggestion: string }[]; keywords: string[]; formatting: string[]; sections: { section: string; tip: string }[]
}
export type AnalysisRow = { id: number; created_at: string; filename: string; job_title: string; company: string; category: string; is_demo: boolean; score: number; missing_count: number }
export type Analysis = AnalysisRow & { result: Result; resume_text: string; jd: string; improvements: Improvements | null }
export type Application = { id: number; company: string; role: string; status: string; applied_on: string; link: string; notes: string }

// Empty in local use (same server). Set VITE_API_URL to the backend address when the frontend is hosted separately.
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '')

import { supabase } from '@/lib/supabase'

async function authHeader(): Promise<Record<string, string>> {
  if (!supabase) return {}
  const { data } = await supabase.auth.getSession() // also refreshes an expiring login
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}
}

function message(detail: unknown, status: number) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d: { loc?: string[]; msg: string }) => `${d.loc?.slice(1).join('.') ?? 'input'}: ${d.msg}`).join('; ')
  return `Request failed (${status}). Is the backend running?`
}

async function raw(path: string, init?: RequestInit) {
  let r: Response
  const headers = { ...(init?.headers as Record<string, string> | undefined), ...(await authHeader()) }
  try { r = await fetch(BASE + '/api' + path, { ...init, headers }) } catch { throw new Error('Cannot reach the ResumeMatch server. Is it still running?') }
  if (r.status === 401 && supabase) void supabase.auth.signOut() // login expired: send the person back to /login
  if (!r.ok) throw new Error(message((await r.json().catch(() => ({}))).detail, r.status))
  return r
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await raw(path, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined })
  return r.status === 204 ? (undefined as T) : r.json()
}
export const apiBlob = async (path: string, body: unknown) => (await raw(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).blob()

export type Parsed = { filename: string; text: string; pages: number; words: number }
export async function uploadResume(file: File, onProgress: (p: number) => void): Promise<Parsed> {
  const auth = await authHeader()
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', BASE + '/api/resume/parse')
    if (auth.Authorization) x.setRequestHeader('Authorization', auth.Authorization)
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 90))
    x.onload = () => {
      let j: any = {}
      try { j = JSON.parse(x.responseText) } catch { /* non-JSON */ }
      if (x.status === 401 && supabase) void supabase.auth.signOut()
      if (x.status === 200) { onProgress(100); resolve(j) } else reject(new Error(message(j.detail, x.status)))
    }
    x.onerror = () => reject(new Error('Cannot reach the ResumeMatch server. Is it still running?'))
    const fd = new FormData(); fd.append('file', file); x.send(fd)
  })
}

export function saveBlob(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = u; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(u), 1000)
}
export const session = {
  get: (k: string) => { try { return sessionStorage.getItem(k) ?? '' } catch { return '' } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch { /* unavailable */ } },
}
