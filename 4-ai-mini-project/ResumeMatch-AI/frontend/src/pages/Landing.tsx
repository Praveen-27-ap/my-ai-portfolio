import { Link } from 'react-router-dom'
import { useAuth } from '@/components/auth'
import { authEnabled } from '@/lib/supabase'
import { motion } from 'framer-motion'
import { ArrowRight, BarChart3, Bot, Briefcase, FileText, Lock, PenLine, ScanSearch, Upload } from 'lucide-react'
import { Logo, ThemeButton } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const features = [
  [ScanSearch, 'Transparent match score', 'A weighted score computed in code, with the formula shown.'],
  [BarChart3, 'Skill gap analysis', 'See matching, missing and additional skills and a learning roadmap.'],
  [PenLine, 'Resume builder', 'Three single-column templates, live preview and selectable-text PDF.'],
  [Bot, 'AI writing tools', 'Cover letters, bullet rewrites, grammar checks and LinkedIn copy.'],
  [Briefcase, 'Application tracker', 'Keep every role, status and note in one place.'],
  [Lock, 'Privacy minded', 'Files are not stored. Emails and phones are redacted before AI calls.'],
] as const
const steps = [['Upload', 'Add your resume as a PDF or DOCX.'], ['Paste the job', 'Add the job description you are targeting.'], ['Get your match', 'Review the score, gaps and rewrites.'], ['Apply better', 'Build a tailored version and track the application.']]
const benefits = ['Know which requirements you already cover', 'Find missing keywords before you apply', 'Turn duty lists into achievement bullets', 'Practise interview answers with feedback', 'Compare up to three roles side by side', 'Keep named resume versions per role']
const faq = [
  ['Does the score predict whether an ATS will pass me?', 'No. It is a transparent estimate of text overlap and resume structure. Real applicant tracking systems differ and are not public.'],
  ['Is my resume stored?', 'The uploaded file is never saved. The extracted text, with emails and phone numbers redacted, is saved with each analysis in your own database and you can delete it any time.'],
  ['Do I need an API key?', 'For real AI output, yes: a Google Gemini key from aistudio.google.com. Without one the app runs in a clearly labelled Demo mode.'],
  ['Which files are supported?', 'Text-based PDF and DOCX up to 5 MB. Scanned or image-only PDFs are rejected.'],
  ['Will the AI invent experience?', 'It is instructed not to and uses placeholders for missing numbers, but language models can make mistakes. Review everything before you use it.'],
]
const up = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } }

export default function Landing() {
  const { session } = useAuth()
  return (
    <div className="overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between p-4"><Logo />
        <div className="flex items-center gap-2"><ThemeButton /><Button asChild size="sm"><Link to={authEnabled && !session ? '/login' : '/app/dashboard'}>{authEnabled && !session ? 'Log in / Sign up' : 'Open app'}</Link></Button></div>
      </header>
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-2 lg:py-24">
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/4 size-[28rem] rounded-full bg-violet-500/20 blur-3xl" />
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="relative">
          <Badge variant="blue">Resume analysis powered by Gemini</Badge>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Your Resume. The Right Job. <span className="text-brand">One Smart Match.</span></h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">Compare your resume with a job description, see what is missing and get specific ways to improve it.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/app/dashboard">Get Started<ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/app/analyze"><Upload />Upload Resume</Link></Button>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="relative">
          <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
            <Card className="mx-auto max-w-md p-6 shadow-2xl shadow-violet-600/15">
              <div className="flex items-center gap-3"><FileText className="text-primary" /><div><p className="text-sm font-semibold">backend-resume.pdf</p><p className="text-xs text-muted-foreground">Illustrative preview</p></div>
                <span className="ml-auto text-3xl font-bold text-brand">82</span></div>
              {[['Required skills', 90], ['Keywords', 74], ['Resume sections', 100], ['ATS readability', 80]].map(([l, v], i) => (
                <div key={l} className="mt-4"><div className="mb-1 flex justify-between text-xs"><span>{l}</span><span>{v}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay: 0.5 + i * 0.2, duration: 0.9 }} /></div></div>
              ))}
              <div className="mt-5 flex flex-wrap gap-2"><Badge variant="green">Python</Badge><Badge variant="green">SQL</Badge><Badge variant="red">Docker</Badge><Badge variant="blue">Figma</Badge></div>
            </Card>
          </motion.div>
        </motion.div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center text-3xl font-bold">Features</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, t, d], i) => (
            <motion.div key={t} {...up} transition={{ delay: i * 0.05 }}><Card className="h-full p-6"><span className="grid size-10 place-items-center rounded-xl bg-brand text-white"><Icon className="size-5" /></span><h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></Card></motion.div>
          ))}
        </div>
      </section>
      <section className="bg-[#0b1030] py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold">How it works</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([t, d], i) => (
              <motion.li key={t} {...up} className="rounded-2xl border border-white/10 bg-white/5 p-5"><span className="grid size-9 place-items-center rounded-full bg-brand font-bold">{i + 1}</span><h3 className="mt-3 font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-300">{d}</p></motion.li>
            ))}
          </ol>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Benefits</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">{benefits.map((b) => <motion.li key={b} {...up} className="flex items-center gap-3 rounded-xl border bg-card p-4 text-sm"><span className="size-2 shrink-0 rounded-full bg-brand" />{b}</motion.li>)}</ul>
        <h2 className="mt-16 text-center text-3xl font-bold">FAQ</h2>
        <div className="mt-8 space-y-3">{faq.map(([q, a]) => (
          <details key={q} className="rounded-xl border bg-card p-4"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-sm text-muted-foreground">{a}</p></details>
        ))}</div>
      </section>
      <footer className="border-t"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-6 text-sm text-muted-foreground"><Logo /><p>Scores and suggestions are guidance only and do not predict hiring outcomes.</p></div></footer>
    </div>
  )
}
