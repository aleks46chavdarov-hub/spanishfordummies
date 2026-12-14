import { useLiveQuery } from 'dexie-react-hooks'
import { Target } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { ArtName } from '../assets/art'
import { Art } from '../components/Art'
import { buttonClass } from '../components/button-class'
import { CaptureCard } from '../components/CaptureCard'
import { GrammarLibrary } from '../components/GrammarLibrary'
import { Card, PageHeader, SectionTitle } from '../components/ui'
import { db } from '../lib/db'
import { ALL_TOPICS, skillScores, skillWord, type Skill } from '../lib/practiceLog'

/** Files that belong in the grammar library even when they came with a lesson. */
const DOC_KINDS = new Set(['word', 'pdf', 'slides', 'sheet', 'text'])
const pct = (x: number) => `${Math.round(x * 100)}%`
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The Grammar tab: add from a photo or file, your grammar sheets and files, then practice with your scores. */
export function Grammar() {
  const lessons = useLiveQuery(() => db.lessons.toArray(), [])
  const files = useLiveQuery(() => db.files.orderBy('createdAt').reverse().toArray(), [])
  const sheets = useLiveQuery(() => db.grammarSheets.orderBy('order').toArray(), [])
  const logs = useLiveQuery(() => db.practiceLogs.toArray(), [])
  const skills = useMemo(() => logs && skillScores(logs), [logs])
  const lessonTitles = useMemo(() => new Map((lessons ?? []).map((l) => [l.id, l.title])), [lessons])
  const loaded = lessons !== undefined && sheets !== undefined && files !== undefined

  return (
    <>
      <PageHeader title="Grammar" hand="Gramática" subtitle="Your rules in one place, and practice" />
      <CaptureCard target="grammar" />

      {loaded ? (
        <GrammarLibrary
          sheets={sheets}
          files={files.filter((f) => !f.lessonId || !lessonTitles.has(f.lessonId) || DOC_KINDS.has(f.kind))}
          lessonTitles={lessonTitles}
        />
      ) : (
        <div className="mt-8 h-60 animate-pulse rounded-3xl bg-surface-2" aria-hidden="true" />
      )}

      <SectionTitle>Practice</SectionTitle>
      <Link
        to="/practice/exercises"
        className="mb-3 flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition hover:bg-surface-2"
      >
        <Art name="onboardingCapture" className="w-20 shrink-0" />
        <span className="min-w-0">
          <span className="block font-serif text-lg font-semibold leading-tight">Exercises</span>
          <span className="mt-1 block text-sm text-ink-soft">Like your homework: choose, fill in, translate, match. Checked for you.</span>
        </span>
      </Link>
      <div className="grid grid-cols-2 gap-3">
        <PracticeCard art="verbs" title="Verb trainer" text="Conjugate yo … ellos" to="/practice/verbs" />
        <PracticeCard art="numbersTime" title="Numbers & time" text="Write them in Spanish" to="/practice/numbers" />
      </div>

      <SectionTitle>Your scores</SectionTitle>
      <GrammarScores skills={skills} />

    </>
  )
}

function GrammarScores({ skills }: { skills?: Skill[] }) {
  const [all, setAll] = useState(false)
  const tried = new Set(skills?.map((s) => s.topic))
  const untried = ALL_TOPICS.filter((t) => !tried.has(t)).length
  const shown = all ? (skills ?? []) : (skills ?? []).slice(0, 5)
  return (
    <Card className="p-0">
        <div className="px-5 py-4">
                    {skills === undefined ? (
            <div className="mt-3 h-16 animate-pulse rounded-2xl bg-surface-2" aria-hidden="true" />
          ) : skills.length === 0 ? (
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Do a few exercises and your scores show up here: which grammar is solid and which needs a little more practice.
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-line">
              {shown.map((s) => (
                <li key={s.topic}>
                  <Link to={s.to} className="flex min-h-16 items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-semibold">{s.label}</span>
                        <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                          {s.right}/{s.total}
                        </span>
                      </span>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                        <span
                          className={`block h-full rounded-full ${s.pct >= 0.9 ? 'bg-success' : s.pct >= 0.7 ? 'bg-accent' : 'bg-primary'}`}
                          style={{ width: pct(Math.max(s.pct, 0.03)) }}
                        />
                      </span>
                      <span className="mt-1 block text-xs text-ink-soft">{skillWord(s)}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-primary">Practise</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {skills && skills.length > 5 && (
            <button onClick={() => setAll(!all)} className="min-h-11 text-sm font-semibold text-primary">
              {all ? 'Show fewer' : `Show all ${skills.length}`}
            </button>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/practice/exercises?kind=mixed" className={buttonClass('secondary', 'px-4 text-sm')}>
              <Target className="size-4 text-primary" aria-hidden="true" /> Quick self-check
            </Link>
            {skills && untried > 0 && <span className="text-sm text-ink-soft">{plural(untried, 'topic')} not tried yet</span>}
          </div>
        </div>
    </Card>
  )
}

function PracticeCard({ art, title, text, to }: { art: ArtName; title: string; text: string; to: string }) {
  return (
    <Link
      to={to}
      className="flex h-full flex-col items-center rounded-3xl border border-line bg-surface p-4 text-center shadow-card transition hover:bg-surface-2"
    >
      <Art name={art} className="w-24" />
      <h3 className="mt-2 font-serif text-lg font-semibold leading-tight">{title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{text}</p>
    </Link>
  )
}
