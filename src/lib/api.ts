import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../../utils/supabase/info'

export const supabase = createClient(`https://${projectId}.supabase.co`, publicAnonKey)
const BASE = `https://${projectId}.supabase.co/functions/v1/make-server-23654ec3`

export type Thesis = {
  id: string; title: string; author: string; discipline: string; year: number; abstract: string
  fileName: string; status: 'active' | 'archived'; archivedAt: string | null
  fileStatus: 'accessible' | 'missing' | 'error'; checkDetail: string | null; lastChecked: string | null
}
export type Stats = {
  total: number; active: number; archived: number; accessible: number; missing: number; error: number
  lastRun: { at: string; checked: number } | null
  schedule: { enabled: boolean; frequency: 'daily' | 'weekly'; hourUtc: number }
  nextRun: string | null; disciplines: string[]
}

async function call<T>(path: string, init: RequestInit = {}, admin = false): Promise<T> {
  const headers = new Headers(init.headers)
  let token = publicAnonKey
  if (admin) token = (await supabase.auth.getSession()).data.session?.access_token ?? ''
  headers.set('Authorization', `Bearer ${token}`)
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  const res = await fetch(`${BASE}${path}`, { ...init, headers })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`)
  return body
}
const post = (path: string, body?: unknown) =>
  call<any>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }, true)

export const api = {
  needsSetup: () => call<{ needsSetup: boolean }>('/setup'),
  setup: (email: string, password: string) => call('/setup', { method: 'POST', body: JSON.stringify({ email, password }) }),
  publicTheses: (limit = 3) => call<{ theses: Thesis[] }>(`/public/theses?limit=${limit}`),
  publicFile: (id: string) => call<{ url: string }>(`/public/theses/${id}/file`),
  stats: () => call<Stats>('/admin/stats', {}, true),
  theses: (q: Record<string, string>) =>
    call<{ total: number; theses: Thesis[]; years: number[] }>(`/admin/theses?${new URLSearchParams(q)}`, {}, true),
  upload: (form: FormData) => call<{ thesis: Thesis }>('/admin/theses', { method: 'POST', body: form }, true),
  archive: (id: string) => post(`/admin/theses/${id}/archive`),
  restore: (id: string) => post(`/admin/theses/${id}/restore`),
  runAll: () => post('/admin/checks/run'),
  recheck: (id: string) => post(`/admin/checks/${id}`),
  setSchedule: (frequency: string) =>
    call('/admin/schedule', { method: 'PUT', body: JSON.stringify({ frequency }) }, true),
}

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC' : '—'
