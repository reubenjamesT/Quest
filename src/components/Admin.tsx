import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, fmtDate, supabase, type Stats, type Thesis } from '../lib/api'

const label = 'font-ui-medium text-[10px] uppercase tracking-wide text-slate'
const primary = 'bg-brand font-ui-medium text-[13px] text-ink h-11 px-4 disabled:opacity-60'
const outline = 'border border-line bg-white font-ui-medium text-[13px] text-ink h-11 px-4'
const field = 'w-full border border-line bg-white px-[13px] text-[13px] outline-none focus:border-brand'

export const go = (h: string) => { location.hash = h }

/* ───────── Shell ───────── */
export function BrandHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-[88px] max-w-[1440px] items-center gap-10 border-b border-line px-6 lg:px-14">
      <a href="#/" className="block"><div className="font-serif text-[25px] leading-none text-ink">QUEST</div>
        <div className="mt-2 font-ui-medium text-[8px] tracking-wide text-slate">A JOURNAL OF RESEARCH &amp; DISCOVERY</div></a>
      <span className={`${label} hidden md:block`}>Administration</span>
      <div className="ml-auto flex items-center gap-8 text-[13px]">
        <a href="#/" className="text-ink">View public site ↗</a>{children}
      </div>
    </header>
  )
}
function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 border-t border-line px-6 py-5 text-[11px] text-slate lg:px-14">
      <span>© 2026 QUEST · Thesis administration</span><span>Knowledge shared. Research preserved.</span>
    </footer>
  )
}

export function AdminLayout({ tab, children }: { tab: 'collection' | 'accessibility'; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <BrandHeader>
        <span className="text-xs text-slate">Administrator <span className="mx-2">·</span>
          <button onClick={async () => { await supabase.auth.signOut(); go('/admin/login') }}>Sign out</button></span>
      </BrandHeader>
      <nav className="bg-ink">
        <div className="mx-auto flex max-w-[1440px] items-center gap-10 px-6 lg:px-14">
          {([['collection', '01', 'Thesis collection', '/admin'], ['accessibility', '02', 'File accessibility', '/admin/accessibility']] as const).map(([k, n, t, h]) => (
            <a key={k} href={`#${h}`} className={`relative h-[56px] py-[18px] font-ui-medium text-[13px] ${tab === k ? 'text-white' : 'text-[#a8b6cc]'}`}>
              <span className="mr-4">{n}</span>{t}
              {tab === k && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-brand" />}
            </a>
          ))}
          <span className="ml-auto hidden text-[11px] text-[#d3dded] md:block">Restricted access · Administrators only</span>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-8 lg:px-14">{children}</main>
      <SiteFooter />
    </div>
  )
}

function useAdminGuard() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      // UI convenience only; the server re-checks the admin role on every request.
      if (data.session?.user.app_metadata?.role === 'admin') setOk(true)
      else { await supabase.auth.signOut(); go('/admin/login') }
    })
  }, [])
  return ok
}

const StatusPill = ({ s }: { s: Thesis['fileStatus'] }) => {
  const m = { accessible: ['bg-[#eaf5ef] text-[#21674a]', 'Accessible'], missing: ['bg-[#fff1f0] text-[#a63737]', 'Missing'], error: ['bg-[#fff6e3] text-[#835c17]', 'Error'] }[s]
  return <span className={`inline-block px-[9px] py-[5px] font-ui-medium text-[11px] ${m[0]}`}>●&nbsp; {m[1]}</span>
}
const PageTitle = ({ eyebrow, title, sub, action }: { eyebrow: string; title: string; sub: string; action?: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div><p className={label}>{eyebrow}</p><h1 className="mt-2 font-serif text-[35px] leading-[1.3] text-ink">{title}</h1><p className="mt-2 text-sm text-slate">{sub}</p></div>
    {action}
  </div>
)
const UploadBtn = () => <a href="#/admin/upload" className={`${primary} inline-flex items-center`}>Upload thesis&nbsp; +</a>

/* ───────── Sign in ───────── */
export function SignIn() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState(false)
  useEffect(() => { api.needsSetup().then((r) => setSetup(r.needsSetup)).catch(() => {}) }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      if (setup) { await api.setup(email, password); setSetup(false) }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      go('/admin')
    } catch (x: any) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <BrandHeader />
      <div className="grid flex-1 lg:grid-cols-[650px_1fr]">
        <section className="hidden bg-ink p-16 text-white lg:block">
          <p className="mt-8 font-ui-medium text-[10px] tracking-wide text-[#a9bad3]">THE QUEST CONTINUES</p>
          <h2 className="mt-14 font-serif text-[49px] leading-[1.45]">Good research.<br />Carefully kept.</h2>
          <p className="mt-10 text-[17px] leading-[1.45] text-[#d1dbe9]">A dedicated space to manage the work that<br />moves knowledge forward.</p>
          <div className="my-14 h-px bg-[#344057]" />
          <ul className="space-y-8 text-sm text-[#e8edf5]"><li>01&nbsp;&nbsp;&nbsp; Upload original research</li><li>02&nbsp;&nbsp;&nbsp; Archive without losing knowledge</li><li>03&nbsp;&nbsp;&nbsp; Keep every thesis accessible</li></ul>
          <p className="mt-28 font-serif-italic text-[20px] leading-[1.45] text-[#c6d4e7]">Knowledge should travel beyond<br />the university gates.</p>
        </section>
        <form onSubmit={submit} className="mx-auto w-full max-w-[560px] px-6 py-16 lg:py-24">
          <p className={label}>Administrator access</p>
          <h1 className="mt-4 font-serif text-[38px] leading-[1.45]">{setup ? 'Create your account.' : 'Welcome back.'}</h1>
          <p className="mt-4 text-[15px] text-slate">{setup ? 'No administrator exists yet. This account will become the first one.' : 'Sign in to manage the QUEST thesis collection.'}</p>
          <label className="mt-10 block font-ui-medium text-[13px]">Email address
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@university.edu" className={`${field} mt-2 h-[52px] font-ui !text-sm`} /></label>
          <label className="mt-6 block font-ui-medium text-[13px]">Password
            <div className="relative mt-2"><input required minLength={8} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={`${field} h-[52px] pr-16 font-ui !text-sm`} />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-4 text-xs">{show ? 'Hide' : 'Show'}</button></div></label>
          {err && <p role="alert" className="mt-4 bg-[#fff1f0] px-4 py-3 text-[13px] text-[#a63737]">{err}</p>}
          <button disabled={busy} className={`${primary} mt-8 !h-11 w-full text-left`}>{busy ? 'Signing in…' : <>{setup ? 'Create account and sign in' : 'Sign in to administration'}&nbsp; →</>}</button>
          <p className="mt-6 text-[13px] text-slate">Forgot your password? Contact your site administrator.</p>
          <div className="mt-14 bg-tint p-5"><p className="font-ui-medium text-[13px]">For authorized administrators only</p>
            <p className="mt-2 text-xs leading-[1.45] text-slate">Your session gives you access to thesis uploads, archives and file-accessibility checks.</p></div>
        </form>
      </div>
      <SiteFooter />
    </div>
  )
}

/* ───────── Thesis collection (active / archived / all) ───────── */
export function Collection() {
  const ok = useAdminGuard()
  const [tab, setTab] = useState<'' | 'active' | 'archived'>('active')
  const [stats, setStats] = useState<Stats | null>(null)
  const [rows, setRows] = useState<Thesis[]>([]), [total, setTotal] = useState(0), [years, setYears] = useState<number[]>([])
  const [q, setQ] = useState(''), [discipline, setDiscipline] = useState(''), [year, setYear] = useState(''), [page, setPage] = useState(1)
  const [notice, setNotice] = useState<{ id: string; msg: string; undo: 'restore' | 'archive' } | null>(null)
  const PS = 5

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([api.stats(), api.theses({ status: tab, q, discipline, year, page: String(page), pageSize: String(PS) })])
    setStats(s); setRows(r.theses); setTotal(r.total); setYears(r.years)
  }, [tab, q, discipline, year, page])
  useEffect(() => { if (ok) load().catch(() => {}) }, [ok, load])
  useEffect(() => setPage(1), [tab, q, discipline, year])
  if (!ok) return null

  async function act(t: Thesis) {
    const archiving = t.status === 'active'
    await (archiving ? api.archive(t.id) : api.restore(t.id))
    setNotice({ id: t.id, undo: archiving ? 'restore' : 'archive', msg: archiving ? 'Thesis archived. Its file and metadata have been preserved.' : 'Thesis restored to the active collection.' })
    load()
  }
  const archived = tab === 'archived'
  const pages = Math.max(1, Math.ceil(total / PS))
  const tabs: [typeof tab, string, number | undefined][] = [['', 'All theses', stats?.total], ['active', 'Active', stats?.active], ['archived', 'Archived', stats?.archived]]

  return (
    <AdminLayout tab="collection">
      <PageTitle eyebrow="The thesis library" action={<UploadBtn />}
        title={archived ? 'Preserved, not removed.' : 'A home for every thesis.'}
        sub={archived ? 'Archived theses stay safely stored with their metadata and can be restored at any time.' : 'Upload, organize and preserve the research in your collection.'} />
      {notice && (
        <div role="status" className="mt-8 flex items-center justify-between bg-[#eaf5ef] px-[18px] py-[18px] font-ui-medium text-[13px] text-[#21674a]">
          {notice.msg}
          <button className="font-ui-semibold" onClick={async () => { await (notice.undo === 'restore' ? api.restore(notice.id) : api.archive(notice.id)); setNotice(null); load() }}>Undo</button>
        </div>)}
      {!archived && !notice && stats && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {([['Total theses', stats.total], ['Active theses', stats.active], ['Archived theses', stats.archived]] as const).map(([l, n]) => (
            <div key={l} className="bg-tint p-5"><p className="font-serif text-[30px] leading-[1.45]">{n}</p><p className="mt-3 text-xs text-slate">{l}</p></div>))}
          <div className="relative bg-[#fff1f0] p-5"><p className="font-serif text-[30px] leading-[1.45]">{stats.missing + stats.error}</p><p className="mt-3 text-xs text-[#a63737]">Files need attention</p>
            <a href="#/admin/accessibility" className="absolute right-5 top-5 text-[11px] text-[#a63737]">Review ↗</a></div>
        </div>)}
      <div className="mt-8 flex gap-8 border-b border-line">
        {tabs.map(([k, l, n]) => (
          <button key={l} onClick={() => { setTab(k); setNotice(null) }} className={`-mb-px border-b-[3px] pb-3 text-[13px] ${tab === k ? 'border-brand font-ui-semibold text-ink' : 'border-transparent text-slate'}`}>{l}&nbsp;&nbsp; {n ?? ''}</button>))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={archived ? 'Search archived theses by title or author' : 'Search by title or author'} className={`${field} h-[42px] max-w-[545px] flex-1 !text-xs`} />
        <select value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={`${outline} min-w-[191px]`}><option value="">All disciplines</option>{stats?.disciplines.map((d) => <option key={d}>{d}</option>)}</select>
        {!archived && <select value={year} onChange={(e) => setYear(e.target.value)} className={`${outline} min-w-[145px]`}><option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>}
        <span className="ml-auto text-xs text-slate">{total} {tab || 'total'} theses</span>
      </div>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[900px] text-left">
        <thead><tr className="bg-tint">{['Thesis / Author', archived ? 'Discipline' : 'Category', 'Year', 'File status', archived ? 'Archived' : 'Last checked', 'Action'].map((h) => <th key={h} className={`${label} px-4 py-[14px] !text-[9px]`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((t, i) => (
          <tr key={t.id} className={`border-b border-line ${i % 2 ? 'bg-[#fafcfe]' : ''}`}>
            <td className="px-4 py-3"><div className="font-serif text-sm">{t.title}</div><div className="mt-1 text-[11px] text-slate">{t.author} · PDF</div></td>
            <td className="px-4 text-xs text-slate">{t.discipline}</td><td className="px-4 text-xs">{t.year}</td>
            <td className="px-4"><StatusPill s={t.fileStatus} /></td>
            <td className="px-4 text-xs text-slate">{archived ? fmtDate(t.archivedAt).replace(/,.*$/, '') : fmtDate(t.lastChecked)}</td>
            <td className="px-4"><button onClick={() => act(t)} className="font-ui-medium text-xs">{t.status === 'active' ? 'Archive' : <>Restore ↗</>}</button></td>
          </tr>))}
          {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate">No theses match.</td></tr>}</tbody></table></div>
      {archived ? (
        <div className="mt-8 bg-tint p-5"><p className="font-serif text-sm">Research remains part of the collection.</p>
          <p className="mt-2 text-xs text-slate">Archived theses are hidden from the public library. Accessibility checks continue while they are archived.</p></div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[11px] text-slate">Showing {total ? (page - 1) * PS + 1 : 0}–{Math.min(page * PS, total)} of {total} theses</span>
          <div className="flex items-center gap-5">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">← Previous</button>
            <span>{page} / {pages}</span>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Next →</button></div>
        </div>)}
    </AdminLayout>
  )
}

/* ───────── Upload ───────── */
export function Upload() {
  const ok = useAdminGuard()
  const [f, setF] = useState({ title: '', author: '', year: String(new Date().getFullYear()), discipline: '', abstract: '', keywords: '' })
  const [file, setFile] = useState<File | null>(null), [rejected, setRejected] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [disc, setDisc] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (ok) api.stats().then((s) => setDisc([...new Set([...s.disciplines, 'Education', 'Environmental science', 'Social sciences', 'Architecture', 'Business', 'Language', 'Law', 'Mathematics', 'Human services'])].sort())) }, [ok])
  if (!ok) return null
  const set = (k: keyof typeof f) => (e: any) => setF({ ...f, [k]: e.target.value })

  function pick(p?: File) {
    if (!p) return
    // Mirrors the server rules so the admin gets feedback before uploading.
    if (!p.name.toLowerCase().endsWith('.pdf') || p.size > 25 * 1024 * 1024) { setRejected(p.name); setFile(null); return }
    setRejected(''); setFile(p)
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('')
    if (!file) return setErr('Choose a PDF file to upload.')
    setBusy(true)
    try {
      const fd = new FormData(); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); fd.append('file', file)
      await api.upload(fd); go('/admin')
    } catch (x: any) { setErr(x.message); setRejected(file.name) } finally { setBusy(false) }
  }
  const L = ({ t, children }: { t: string; children: ReactNode }) => <label className="block font-ui-medium text-xs">{t}<div className="mt-2 font-ui text-[13px]">{children}</div></label>
  return (
    <AdminLayout tab="collection">
      <p className={label}>Thesis collection / New thesis</p>
      <h1 className="mt-2 font-serif text-[35px] leading-[1.3]">Make room for new research.</h1>
      <p className="mt-2 text-sm text-slate">Add the thesis file and its details. Fields marked * are required.</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_432px]">
        <form onSubmit={submit} className="space-y-6">
          <h2 className="font-serif text-[17px]">01&nbsp;&nbsp; Thesis details</h2>
          <L t="Thesis title *"><input required value={f.title} onChange={set('title')} className={`${field} h-[46px]`} /></L>
          <div className="grid gap-6 sm:grid-cols-[1fr_198px_194px]">
            <L t="Author *"><input required value={f.author} onChange={set('author')} className={`${field} h-[46px]`} /></L>
            <L t="Publication year *"><input required type="number" min="1900" max="2100" value={f.year} onChange={set('year')} className={`${field} h-[46px]`} /></L>
            <L t="Discipline *"><select required value={f.discipline} onChange={set('discipline')} className={`${field} h-[46px]`}><option value="">Select…</option>{disc.map((d) => <option key={d}>{d}</option>)}</select></L>
          </div>
          <L t="Abstract"><textarea value={f.abstract} onChange={set('abstract')} className={`${field} h-[78px] py-3`} /></L>
          <L t="Keywords"><input value={f.keywords} onChange={set('keywords')} placeholder="Separate with commas" className={`${field} h-[46px]`} /></L>
          <h2 className="pt-2 font-serif text-[17px]">02&nbsp;&nbsp; Thesis file</h2>
          <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {file ? (
            <div className="relative border border-line bg-tint px-[15px] py-[13px]"><span className="absolute left-[15px] top-6 font-ui-semibold text-[11px]">PDF</span>
              <div className="pl-[60px]"><p className="font-ui-medium text-[13px]">{file.name}</p><p className="mt-1 text-[11px] text-[#21674a]">{(file.size / 1048576).toFixed(1)} MB · PDF validated · Ready to upload</p></div>
              <button type="button" onClick={() => input.current?.click()} className="absolute right-6 top-[25px] text-xs">Replace</button></div>
          ) : (
            <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
              className="flex h-[70px] w-full items-center justify-center border border-dashed border-slate bg-tint text-[13px] text-slate">Choose or drop a PDF file (max 25 MB)</button>)}
          {err && <p role="alert" className="text-[13px] text-[#a63737]">{err}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <button disabled={busy} className={`${primary} w-[184px] text-left`}>{busy ? 'Uploading…' : 'Upload thesis  ↑'}</button>
            <button type="button" onClick={() => go('/admin')} className={outline}>Cancel</button>
            <span className="text-[11px] text-slate">Files are stored securely. No existing thesis will be replaced.</span></div>
        </form>
        <aside className="space-y-5">
          <div className="bg-ink p-6 text-white"><h3 className="font-serif text-[25px] leading-[1.45]">A complete record.<br />A lasting contribution.</h3>
            <p className="mt-10 font-ui-medium text-[10px] text-[#becee5]">FILE REQUIREMENTS</p>
            <ul className="mt-4 space-y-1 text-[13px] text-[#e1e8f2]"><li>01&nbsp;&nbsp;&nbsp; PDF files only</li><li>02&nbsp;&nbsp;&nbsp; Maximum file size: 25 MB</li><li>03&nbsp;&nbsp;&nbsp; A readable, non-password-protected file</li></ul>
            <div className="my-6 h-px bg-[#344057]" /><p className="text-xs leading-[1.45] text-[#d0dbea]">After upload, the thesis is added to the active collection and checked for accessibility.</p></div>
          {rejected && <div role="alert" className="bg-[#fff1f0] p-5 text-[#a63737]"><p className="font-ui-semibold text-[13px]">Previous file wasn’t added</p>
            <p className="mt-3 text-xs leading-[1.45]">{rejected} is not supported.<br />Choose a PDF file up to 25 MB.</p></div>}
          <div className="bg-tint p-5"><h3 className="font-serif text-base">Before you publish</h3>
            <p className="mt-3 text-xs leading-[1.45] text-slate">Confirm the title, author and publication year. You can archive the thesis later without deleting its file or metadata.</p></div>
        </aside>
      </div>
    </AdminLayout>
  )
}

/* ───────── File accessibility ───────── */
export function Accessibility() {
  const ok = useAdminGuard()
  const [stats, setStats] = useState<Stats | null>(null), [rows, setRows] = useState<Thesis[]>([])
  const [tab, setTab] = useState<'attention' | 'all'>('attention'), [running, setRunning] = useState(false)
  const load = useCallback(async () => {
    const [s, r] = await Promise.all([api.stats(), api.theses({ page: '1', pageSize: '500' })])
    setStats(s); setRows(r.theses)
  }, [])
  useEffect(() => { if (ok) load().catch(() => {}) }, [ok, load])
  if (!ok || !stats) return null
  const bad = rows.filter((t) => t.fileStatus !== 'accessible')
  const shown = tab === 'attention' ? bad : rows
  const detail = (t: Thesis) => (t.checkDetail ?? 'Accessible|File can be reached and read.').split('|')
  const sum = [['Accessible', stats.accessible, 'bg-tint'], ['Missing', stats.missing, 'bg-[#fff1f0]'], ['Error', stats.error, 'bg-[#fff6e3]']] as const
  return (
    <AdminLayout tab="accessibility">
      <PageTitle eyebrow="Collection health" title="Keep knowledge within reach." sub={`Monitor file availability across all ${stats.total} theses, including archived research.`}
        action={<button disabled={running} onClick={async () => { setRunning(true); try { await api.runAll(); await load() } finally { setRunning(false) } }} className={`${primary} w-[184px] text-left`}>{running ? 'Checking…' : 'Run all checks  ↻'}</button>} />
      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_432px]">
        <div>
          <div className="grid gap-6 sm:grid-cols-3">{sum.map(([l, n, c]) => <div key={l} className={`${c} p-5`}><p className="font-serif text-[30px] leading-[1.45]">{n}</p><p className="mt-3 text-xs text-slate">{l}</p></div>)}</div>
          {bad.length > 0 && <div className="mt-6 bg-[#fff1f0] p-5 text-[#a63737]"><p className="font-ui-semibold text-[15px]">{bad.length} file{bad.length > 1 ? 's' : ''} need{bad.length > 1 ? '' : 's'} your attention</p>
            <p className="mt-2 text-xs">{stats.missing} could not be found. {stats.error} could not be read. Review the results below.</p></div>}
        </div>
        <div className="bg-ink p-[22px] text-white">
          <div className="flex items-center justify-between"><h3 className="font-serif text-[21px]">Scheduled checks</h3><span className="font-ui-semibold text-[9px] text-[#b8e6d1]">{stats.schedule.enabled ? 'ENABLED' : 'PAUSED'}</span></div>
          <p className="mt-6 text-sm">{stats.schedule.frequency === 'daily' ? 'Every day' : 'Every week'} at {String(stats.schedule.hourUtc).padStart(2, '0')}:00 UTC</p>
          <p className="mt-2 text-xs text-[#bdcce0]">Next run: {fmtDate(stats.nextRun)}</p>
          <div className="my-5 h-px bg-[#344057]" />
          <select value={stats.schedule.frequency} onChange={async (e) => { await api.setSchedule(e.target.value); load() }} className="bg-transparent text-[13px]"><option className="text-ink" value="daily">Daily</option><option className="text-ink" value="weekly">Weekly</option></select>
        </div>
      </div>
      <div className="mt-8 flex gap-8 border-b border-line">
        {([['attention', `Attention needed   ${bad.length}`], ['all', `All files   ${rows.length}`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px whitespace-pre border-b-[3px] pb-3 text-[13px] ${tab === k ? 'border-brand font-ui-semibold' : 'border-transparent text-slate'}`}>{l}</button>))}
      </div>
      <p className="mt-5 text-xs text-slate">{stats.lastRun ? `Last completed: ${fmtDate(stats.lastRun.at)} · ${stats.lastRun.checked} of ${stats.total} checked` : 'No checks have run yet.'}</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[900px] text-left">
        <thead><tr className="bg-tint">{['Thesis / Author', 'Status', 'Check result', 'Last checked', 'Action'].map((h) => <th key={h} className={`${label} px-4 py-[14px] !text-[9px]`}>{h}</th>)}</tr></thead>
        <tbody>{shown.map((t, i) => (
          <tr key={t.id} className={`border-b border-line ${i % 2 ? 'bg-[#fafcfe]' : ''}`}>
            <td className="px-4 py-3"><div className="font-serif text-sm">{t.title}</div><div className="mt-1 text-[11px] text-slate">{t.author} · {t.status === 'active' ? 'Active' : 'Archived'}</div></td>
            <td className="px-4"><StatusPill s={t.fileStatus} /></td>
            <td className="px-4"><div className="font-ui-medium text-xs">{detail(t)[0]}</div><div className="mt-1 text-[11px] text-slate">{detail(t)[1]}</div></td>
            <td className="px-4 text-[11px] text-slate">{fmtDate(t.lastChecked)}</td>
            <td className="px-4"><button onClick={async () => { await api.recheck(t.id); load() }} className="font-ui-medium text-xs">Recheck</button></td></tr>))}
          {shown.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-slate">Every file is accessible.</td></tr>}</tbody></table></div>
      <p className="mt-6 text-[11px] text-slate">Accessible: file can be reached and read. Missing: file not found. Error: access or read failure.</p>
    </AdminLayout>
  )
}
