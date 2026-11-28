import { useEffect, useState } from 'react'
import { api, type Thesis } from '../lib/api'

const eyebrow = "font-ui-semibold text-[11px] tracking-[1.6px] uppercase"
const btn = "inline-flex items-center rounded-[4px] bg-[#3b82f6] px-5 py-4 font-ui-medium text-sm text-[#0f172a]"
const disciplines = ['Education', 'Sciences', 'Social sciences', 'Mathematics', 'Language', 'Law', 'Human services']
const objectives = [
  ['Promote scholarly excellence', 'Advance original, methodologically sound research that contributes meaningfully to knowledge and strengthens scholarly practice.'],
  ['Uphold quality and research ethics', 'Ensure rigor through double-blind peer review and adherence to recognized publication standards and ethical research practices.'],
  ['Keep knowledge open to everyone', 'Provide free, open access to research articles and published theses, so valuable insights can be read, shared, and used without barriers.'],
  ['Bring disciplines into conversation', 'Encourage inquiry across education, the sciences, social sciences, mathematics, language, law, and human services.'],
  ['Nurture the next generation of researchers', 'Support students and early-career researchers while pursuing indexing in recognized databases to broaden research visibility.'],
]

export default function Landing() {
  const [theses, setTheses] = useState<Thesis[]>([])
  const [discipline, setDiscipline] = useState<string | null>(null)
  const [opening, setOpening] = useState<string | null>(null)

  useEffect(() => {
    api.publicTheses(3).then((r) => setTheses(r.theses)).catch(() => setTheses([]))
  }, [])

  async function read(id: string) {
    setOpening(id)
    try {
      const { url } = await api.publicFile(id)
      if (url) window.open(url, '_blank', 'noopener')
    } catch { /* file unavailable */ } finally { setOpening(null) }
  }

  const shown = discipline ? theses.filter((t) => t.discipline === discipline) : theses

  return (
    <div className="bg-white text-[#0f172a]">
      <header className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 border-b border-[#334155]/20 px-6 py-6 lg:px-20">
        <div>
          <div className="font-serif text-[27px] leading-tight">QUEST</div>
          <div className={`${eyebrow} mt-2 !text-[11px]`}>Annual Multidisciplinary Journal</div>
        </div>
        <nav className="hidden gap-8 font-ui-medium text-sm text-[#334155] md:flex">
          <a href="#library">Thesis library</a><a href="#objectives">About the journal</a><a href="#objectives">Our objectives</a>
        </nav>
        <a href="#library" className={btn}>Library&nbsp; ↗</a>
      </header>

      <section className="mx-auto grid max-w-[1360px] gap-12 px-6 py-12 lg:grid-cols-[1fr_442px] lg:px-20 lg:py-12">
        <div className="pt-6">
          <p className={`${eyebrow} text-[#334155]`}>Open access. Open possibilities.</p>
          <h1 className="mt-10 font-serif text-[40px] leading-[1.24] sm:text-[62px]">A world of research.<br />Open to everyone.</h1>
          <p className="mt-8 max-w-[710px] text-lg leading-[1.65] text-[#334155]">A home for published theses and original research. Connecting students, scholars, practitioners, and curious minds with knowledge that moves us forward.</p>
          <div className="mt-10 flex flex-wrap items-center gap-8">
            <a href="#library" className={`${btn} min-w-[290px]`}>Browse the thesis library&nbsp;&nbsp; →</a>
            <a href="#objectives" className="font-ui-medium text-sm">Discover our mission&nbsp; ↗</a>
          </div>
          <p className="mt-12 text-[13px] text-[#334155]">Free to read. No subscription. Knowledge for everyone.</p>
        </div>
        <aside className="flex min-h-[552px] flex-col justify-between rounded-[3px] bg-[#0f172a] p-[34px] text-white">
          <div><div className={eyebrow}>QUEST</div><div className="mt-6 h-px bg-white/40" /></div>
          <div>
            <h2 className="font-serif text-[40px] leading-[1.2] sm:text-[51px]">Good<br />research.<br />Open to all.</h2>
            <p className="mt-10 text-[17px] leading-[1.5]">Ideas gain value<br />when they are shared.</p>
          </div>
          <div><div className="h-px bg-white/40" /><div className="mt-7 flex items-center justify-between"><span className={eyebrow}>Inquiry without barriers</span><span className="text-[32px]">↗</span></div></div>
        </aside>
      </section>

      <section className="bg-[#0f172a] text-white">
        <ul className="mx-auto grid max-w-[1360px] gap-4 px-6 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:px-20">
          {['Original scholarship', 'Double-blind peer review', 'Free and open access', 'Across disciplines'].map((p, i) => (
            <li key={p} className="flex items-center gap-4 text-[15px] font-ui-medium lg:border-l lg:border-white/20 lg:pl-6 first:lg:border-0 first:lg:pl-0">
              <span className="font-ui-semibold text-xs">0{i + 1}</span>{p}
            </li>
          ))}
        </ul>
      </section>

      <section id="library" className="mx-auto max-w-[1360px] px-6 py-16 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`${eyebrow} text-[#334155]`}>The thesis library</p>
            <h2 className="mt-4 font-serif text-[32px] leading-tight sm:text-[40px]">Find your next perspective.</h2>
            <p className="mt-4 text-base text-[#334155]">Explore original inquiry. Discover new connections. Build on what comes before.</p>
          </div>
          <a href="#library" className="font-ui-semibold text-sm text-[#334155]">Browse all theses&nbsp; →</a>
        </div>
        <div className="mt-12 grid gap-7 md:grid-cols-3">
          {shown.map((t) => (
            <article key={t.id} className="flex min-h-[266px] flex-col rounded-[4px] border border-[#334155]/20 bg-[#f0f8ff] p-6">
              <p className={`${eyebrow} text-[#334155]`}>{t.discipline}</p>
              <h3 className="mt-5 font-serif text-[23px] leading-[1.35]">{t.title}</h3>
              <p className="mt-4 text-[13px] leading-[1.6] text-[#334155]">{t.author} · {t.year}</p>
              <div className="mt-auto flex items-center justify-between border-t border-[#334155]/20 pt-4 text-xs text-[#334155]">
                <span>Research thesis</span>
                <button onClick={() => read(t.id)} className="font-ui-semibold">{opening === t.id ? 'Opening…' : 'Read thesis  ↗'}</button>
              </div>
            </article>
          ))}
          {shown.length === 0 && <p className="text-sm text-[#334155]">No theses to show for this discipline yet.</p>}
        </div>
        <p className="mt-8 text-[11px] text-[#334155]">Showing the latest published theses</p>
      </section>

      <section id="objectives" className="mx-auto grid max-w-[1360px] gap-12 px-6 py-16 lg:grid-cols-[420px_1fr] lg:gap-[48px] lg:px-20">
        <div>
          <p className={`${eyebrow} text-[#334155]`}>Why we exist</p>
          <h2 className="mt-9 font-serif text-[34px] leading-[1.3] sm:text-[43px]">Better research.<br />Broader reach.</h2>
          <p className="mt-10 text-[17px] leading-[1.7] text-[#334155]">Five commitments guide what we publish, how we work, and who we serve.</p>
          <div className="mt-10 h-[3px] w-12 bg-[#334155]" />
          <p className="mt-9 font-serif-italic text-[28px] leading-[1.5] text-[#334155]">Knowledge should travel beyond the university gates.</p>
        </div>
        <ol>
          {objectives.map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[62px_1fr] gap-x-5 border-t border-[#334155]/20 py-6 last:border-b">
              <span className="font-serif text-[25px] text-[#334155]">0{i + 1}</span>
              <div><h3 className="font-serif text-[23px] leading-[1.4]">{t}</h3><p className="mt-4 text-base leading-[1.65] text-[#334155]">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-[#f0f8ff]">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-6 py-14 lg:grid-cols-[508px_1fr] lg:px-20">
          <div>
            <p className={`${eyebrow} text-[#334155]`}>Research across boundaries</p>
            <h2 className="mt-8 font-serif text-[35px] leading-[1.3]">Different fields.<br />Shared curiosity.</h2>
            <p className="mt-8 text-[15px] text-[#334155]">Follow a familiar subject. Find an unexpected connection.</p>
          </div>
          <div>
            <div className="flex flex-wrap gap-3">
              {disciplines.map((d) => (
                <button key={d} onClick={() => { setDiscipline(discipline === d ? null : d); location.hash = 'library' }}
                  className={`rounded-[4px] border border-[#334155]/20 px-[17px] py-[14px] font-ui-medium text-sm text-[#0f172a] ${discipline === d ? 'bg-[#0f172a] !text-white' : 'bg-[#3b82f6]'}`}>{d}</button>
              ))}
            </div>
            <button onClick={() => setDiscipline(null)} className="mt-14 font-ui-semibold text-sm text-[#334155]">Explore all disciplines&nbsp; →</button>
          </div>
        </div>
      </section>

      <section className="bg-[#0f172a] text-white">
        <div className="mx-auto grid max-w-[1360px] gap-8 px-6 py-14 lg:grid-cols-[1fr_298px] lg:px-20">
          <div>
            <p className={eyebrow}>For authors &amp; emerging scholars</p>
            <h2 className="mt-8 font-serif text-[30px] leading-[1.35] sm:text-[37px]">Your research deserves<br />to be part of the conversation.</h2>
            <p className="mt-8 text-base">Find a supportive home for original inquiry, guided by rigor and research ethics.</p>
          </div>
          <div className="self-center">
            <a href="#objectives" className="flex h-14 items-center rounded-[4px] bg-[#3b82f6] px-[22px] font-ui-semibold text-sm text-[#0f172a]">View author guidelines&nbsp;&nbsp; ↗</a>
            <p className="mt-5 text-[13px] leading-[1.5]">For students, early-career researchers, and established scholars.</p>
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-[1360px] px-6 pt-12 lg:px-20">
        <div className="grid gap-10 md:grid-cols-[1fr_auto_auto] md:gap-[120px]">
          <div><div className="font-serif text-[26px]">QUEST</div><p className="mt-4 text-sm text-[#334155]">Original inquiry. Shared knowledge. Open possibilities.</p></div>
          <div><p className={`${eyebrow} text-[#334155]`}>Explore</p><ul className="mt-4 space-y-1 text-[13px] leading-[1.9] text-[#334155]"><li>Thesis library</li><li>Disciplines</li><li>About the journal</li></ul></div>
          <div><p className={`${eyebrow} text-[#334155]`}>Publish</p><ul className="mt-4 space-y-1 text-[13px] leading-[1.9] text-[#334155]"><li>Author guidelines</li><li>Peer review &amp; ethics</li><li>Contact the journal</li><li><a href="#/admin/login" className="underline-offset-2 hover:underline">Admin Login</a></li></ul></div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-2 border-t border-[#334155]/20 py-6 text-xs text-[#334155]"><span>© 2026 QUEST</span><span>Research is for everyone. Always open access.</span></div>
      </footer>
    </div>
  )
}
