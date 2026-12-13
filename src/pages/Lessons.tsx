import { useLiveQuery } from 'dexie-react-hooks'
import { BookMarked, CalendarDays, ChevronRight, FileUp, GraduationCap, Plus, Search, Target, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Art } from '../components/Art'
import { buttonClass } from '../components/button-class'
import { EmptyState } from '../components/EmptyState'
import { LessonActions } from '../components/LessonActions'
import { FileIcon, FileRow } from '../components/LessonFiles'
import { useAddFiles } from '../components/useAddFiles'
import { Button, Card, PageHeader, SectionTitle } from '../components/ui'
import { capFirst } from '../lib/dates'
import { db, type Lesson, type LessonFile, type Photo } from '../lib/db'
import { fileTitle, kindLabels } from '../lib/files'
import { createLesson, lessonAgo, lessonDateLabel, todayIso } from '../lib/lessons'
import { searchMaterial, type Hit } from '../lib/material'
import { thumbUrl } from '../lib/photos'
import { usePrefs } from '../lib/prefs'
import { ALL_TOPICS, skillScores, skillWord, type Skill } from '../lib/practiceLog'
import { masteryByLesson, statusByEntry, type Mastery } from '../lib/progress'
import { practiceForText, type PracticeLink } from '../lib/sheetPractice'

/** Files that belong in the grammar library even when they came with a lesson. */
const DOC_KINDS = new Set(['word', 'pdf', 'slides', 'sheet', 'text'])
const pct = (x: number) => `${Math.round(x * 100)}%`
const byDate = (a: Lesson, b: Lesson) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The lessons page: what you're studying now, where you're at, your grammar, and every lesson. */
export function Lessons() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const { studyLang, courseLevel } = usePrefs()
  const lessons = useLiveQuery(() => db.lessons.toArray().then((l) => l.sort(byDate)), [])
  const entries = useLiveQuery(() => db.entries.toArray(), [])
  const cards = useLiveQuery(() => db.cards.toArray(), [])
  // Photos aren't indexed by date (only by lesson), so they're sorted here.
  const photos = useLiveQuery(() => db.photos.toArray().then((p) => p.sort((a, b) => a.createdAt - b.createdAt)), [])
  const files = useLiveQuery(() => db.files.orderBy('createdAt').reverse().toArray(), [])
  const sheets = useLiveQuery(() => db.grammarSheets.orderBy('order').toArray(), [])
  const logs = useLiveQuery(() => db.practiceLogs.toArray(), [])
  const [query, setQuery] = useState('')

  const status = useMemo(() => statusByEntry(cards ?? []), [cards])
  const mastery = useMemo(() => masteryByLesson(entries ?? [], status), [entries, status])
  const photosBy = useMemo(() => groupBy(photos, (p) => p.lessonId), [photos])
  const filesBy = useMemo(() => groupBy(files, (f) => f.lessonId), [files])
  const wordsBy = useMemo(() => groupBy(entries?.filter((e) => !e.archived), (e) => e.lessonId), [entries])

  const loaded = lessons !== undefined && sheets !== undefined && files !== undefined
  // /lessons#grammar (from a grammar sheet's back link) opens at the grammar library.
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [loaded, hash])

  const newLesson = async () => navigate(`/lessons/${await createLesson()}`)
  const hits = useMemo(
    () => (loaded && query.trim().length >= 2 ? searchMaterial(query, { lessons: lessons!, sheets: sheets!, files: files! }) : null),
    [loaded, query, lessons, sheets, files],
  )

  if (!loaded) {
    return (
      <>
        <PageHeader title="Lessons" subtitle="Tus clases" />
        <div className="mt-4 space-y-3" aria-hidden="true">
          <div className="h-12 animate-pulse rounded-2xl bg-surface-2" />
          <div className="h-72 animate-pulse rounded-3xl bg-surface-2" />
          <div className="h-40 animate-pulse rounded-3xl bg-surface-2" />
        </div>
      </>
    )
  }

  const current = lessons[0]
  const lessonTitles = new Map(lessons.map((l) => [l.id, l.title]))
  const nothingYet = !lessons.length && !sheets.length && !files.length

  return (
    <>
      <PageHeader
        title="Lessons"
        subtitle="Tus clases"
        action={
          lessons.length > 0 && (
            <div className="flex shrink-0 items-end gap-2">
              <Art name="hero" className="-mb-2 hidden w-16 min-[380px]:block md:w-20" />
              <Button className="mt-2 px-4" onClick={() => void newLesson()}>
                <Plus className="size-5" aria-hidden="true" /> New lesson
              </Button>
            </div>
          )
        }
      />

      {nothingYet ? (
        <EmptyState
          art="hero"
          title="Your lessons live here"
          text="After each class, log a lesson: photos of the board, your Word files and notes, and the new words. Everything for the class in one place."
          action={
            <div className="flex flex-col items-center gap-3">
              <Button onClick={() => void newLesson()}>Log your first lesson</Button>
              <Link to="/settings#data" className="text-sm font-semibold text-primary">
                or import your starter pack
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <label className="relative mt-3 block">
            <span className="sr-only">Search your lessons, notes, grammar and files</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
              placeholder="Search notes, grammar, files…"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="h-12 w-full rounded-2xl border border-line bg-surface pl-12 pr-12 text-ink shadow-card placeholder:text-ink-soft/80 focus:border-primary focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-soft hover:text-ink"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            )}
          </label>

          {hits ? (
            <SearchResults hits={hits} query={query} lessonTitles={lessonTitles} />
          ) : (
            <>
              <SectionTitle>Now studying</SectionTitle>
              {current ? (
                <NowStudying
                  lesson={current}
                  mastery={mastery.get(current.id)}
                  photos={photosBy.get(current.id) ?? []}
                  files={filesBy.get(current.id) ?? []}
                  canRecap={(wordsBy.get(current.id) ?? []).some((e) => e[studyLang]?.trim())}
                  verbs={(wordsBy.get(current.id) ?? []).filter((e) => e.type === 'verb').length}
                  onNew={() => void newLesson()}
                />
              ) : (
                <Card className="flex items-center gap-4 py-4">
                  <GraduationCap className="size-7 shrink-0 text-primary" strokeWidth={1.8} aria-hidden="true" />
                  <p className="flex-1 text-[15px] text-ink-soft">Log a lesson after class: photos, files, notes and new words together.</p>
                  <Button className="px-4" onClick={() => void newLesson()}>
                    Log
                  </Button>
                </Card>
              )}

              <WhereYouAre
                courseLevel={courseLevel}
                known={[...status.values()].filter((s) => s === 'known').length}
                words={entries?.filter((e) => !e.archived).length}
                lessons={lessons.length}
                skills={logs && skillScores(logs)}
              />

              <GrammarLibrary sheets={sheets} files={files.filter((f) => !f.lessonId || !lessonTitles.has(f.lessonId) || DOC_KINDS.has(f.kind))} lessonTitles={lessonTitles} />

              {lessons.length > 0 && (
                <AllLessons lessons={lessons} mastery={mastery} photosBy={photosBy} filesBy={filesBy} wordsBy={wordsBy} onNew={() => void newLesson()} />
              )}
            </>
          )}
        </>
      )}
    </>
  )
}

function groupBy<T>(items: T[] | undefined, key: (t: T) => string | undefined): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const t of items ?? []) {
    const k = key(t)
    if (!k) continue
    const list = m.get(k)
    if (list) list.push(t)
    else m.set(k, [t])
  }
  return m
}

function countsLine(words: number, photos: number, files: number, notes: boolean): string {
  const parts = [words && plural(words, 'word'), photos && plural(photos, 'photo'), files && plural(files, 'file'), notes && 'notes'].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Nothing added yet'
}

function MasteryBar({ m, className = '' }: { m: Mastery; className?: string }) {
  return (
    <span className={`flex h-2 overflow-hidden rounded-full bg-surface-2 ${className}`} aria-hidden="true">
      <span className="bg-success" style={{ width: pct(m.known / m.total) }} />
      <span className="bg-accent" style={{ width: pct(m.learning / m.total) }} />
    </span>
  )
}

function NowStudying({
  lesson,
  mastery,
  photos,
  files,
  canRecap,
  verbs,
  onNew,
}: {
  lesson: Lesson
  mastery?: Mastery
  photos: Photo[]
  files: LessonFile[]
  canRecap: boolean
  verbs: number
  onNew: () => void
}) {
  const isToday = lesson.date === todayIso()
  const shown = photos.slice(0, 4)
  const practice: PracticeLink[] = useMemo(() => {
    const text = [lesson.title, lesson.notes, ...files.map((f) => `${fileTitle(f)}\n${(f.text ?? '').slice(0, 1500)}`)].join('\n')
    const links = practiceForText(text, 3)
    if (verbs > 0) links.unshift({ label: `This lesson’s verbs (${verbs})`, to: `/practice/verbs?lesson=${lesson.id}` })
    return links
  }, [lesson, files, verbs])

  return (
    <>
      <Card className="overflow-hidden p-0">
        <Link to={`/lessons/${lesson.id}`} className="block px-5 pb-4 pt-5 transition hover:bg-surface-2/60">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-ink-soft">
            {lessonDateLabel(lesson.date)}
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${isToday ? 'bg-primary-soft text-danger' : 'bg-surface-2 text-ink-soft'}`}>
              {lessonAgo(lesson.date)}
            </span>
          </span>
          <span className="mt-1 flex items-start gap-2">
            <span className="min-w-0 flex-1 font-serif text-[24px] font-semibold leading-tight">{lesson.title}</span>
            <ChevronRight className="mt-1.5 size-5 shrink-0 text-ink-soft" aria-hidden="true" />
          </span>
          <span className="mt-1.5 block text-sm text-ink-soft">
            {countsLine(mastery?.total ?? 0, photos.length, files.length, !!lesson.notes.trim())}
          </span>
          {mastery && mastery.total > 0 && (
            <span className="mt-3 block">
              <MasteryBar m={mastery} />
              <span className="mt-1.5 block text-xs text-ink-soft">
                {mastery.known} known · {mastery.learning} learning · {mastery.new} new
              </span>
            </span>
          )}
        </Link>

        {shown.length > 0 && (
          <Link to={`/lessons/${lesson.id}`} aria-label={`${plural(photos.length, 'photo')} from this lesson`} className="grid grid-cols-4 gap-1.5 px-5 pb-4">
            {shown.map((p, i) => (
              <span key={p.id} className="relative block aspect-square overflow-hidden rounded-xl border border-line bg-surface-2">
                <img src={thumbUrl(p)} alt="" className="size-full object-cover" draggable={false} />
                {i === shown.length - 1 && photos.length > shown.length && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/55 text-sm font-semibold text-paper">+{photos.length - shown.length}</span>
                )}
              </span>
            ))}
          </Link>
        )}

        <div className="border-t border-line p-3">
          <LessonActions lessonId={lesson.id} canRecap={canRecap} from="/lessons" />
        </div>

        {practice.length > 0 && (
          <div className="border-t border-line px-5 py-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Practise this lesson</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {practice.map((p) => (
                <li key={p.to}>
                  <Link to={p.to} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
                    <Target className="size-4 text-primary" aria-hidden="true" />
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {!isToday && (
        <button
          onClick={onNew}
          className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line px-4 text-left hover:bg-surface"
        >
          <Plus className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-[15px]">
            <b>Class today?</b> <span className="text-ink-soft">Start a new lesson</span>
          </span>
        </button>
      )}
    </>
  )
}

function WhereYouAre({ courseLevel, known, words, lessons, skills }: { courseLevel: string; known: number; words?: number; lessons: number; skills?: Skill[] }) {
  const [all, setAll] = useState(false)
  const [band, half] = courseLevel.split('.')
  const tried = new Set(skills?.map((s) => s.topic))
  const untried = ALL_TOPICS.filter((t) => !tried.has(t)).length
  const shown = all ? (skills ?? []) : (skills ?? []).slice(0, 5)
  return (
    <>
      <SectionTitle
        action={
          <Link to="/progress" className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary">
            <CalendarDays className="size-4" aria-hidden="true" /> Calendar
          </Link>
        }
      >
        Where you're at
      </SectionTitle>
      <Card className="p-0">
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
          <Link to="/progress" className="px-2 py-4 transition hover:bg-surface-2">
            <span className="block font-serif text-2xl font-semibold">{band}</span>
            <span className="block text-xs text-ink-soft">{half === '1' ? 'first half' : 'second half'}</span>
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Course level</span>
          </Link>
          <Link to="/notebook?status=known" className="px-2 py-4 transition hover:bg-surface-2">
            <span className="block font-serif text-2xl font-semibold">{known}</span>
            <span className="block text-xs text-ink-soft">of {words ?? '–'} words</span>
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Known</span>
          </Link>
          <button
            onClick={() => document.getElementById('all-lessons')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="px-2 py-4 transition hover:bg-surface-2"
          >
            <span className="block font-serif text-2xl font-semibold">{lessons}</span>
            <span className="block text-xs text-ink-soft">logged</span>
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Lessons</span>
          </button>
        </div>

        <div className="px-5 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Grammar practice</h3>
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
    </>
  )
}

function GrammarLibrary({ sheets, files, lessonTitles }: { sheets: { id: string; title: string; subtitle?: string }[]; files: LessonFile[]; lessonTitles: Map<string, string> }) {
  const navigate = useNavigate()
  const [allSheets, setAllSheets] = useState(false)
  const [allFiles, setAllFiles] = useState(false)
  const { pick, input, busy } = useAddFiles(undefined, (r) => {
    if (r.files.length === 1) navigate(`/files/${r.files[0].id}`, { state: { from: '/lessons#grammar' } })
  })
  const shownSheets = allSheets ? sheets : sheets.slice(0, 6)
  const shownFiles = allFiles ? files : files.slice(0, 5)

  return (
    <section id="grammar" className="scroll-mt-4" aria-labelledby="grammar-title">
      <SectionTitle
        action={
          <button onClick={pick} disabled={busy} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary">
            <FileUp className="size-4" aria-hidden="true" /> {busy ? 'Saving…' : 'Add a file'}
          </button>
        }
      >
        <span id="grammar-title">Grammar</span>
      </SectionTitle>

      {sheets.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-line py-3 pl-5 pr-3">
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-lg font-semibold leading-snug">Your grammar sheets</span>
              <span className="mt-0.5 block text-sm leading-snug text-ink-soft">Rules, tables and traps from your notes, each with practice.</span>
            </span>
            <Art name="grammar" className="w-28 shrink-0 sm:w-36" />
          </div>
          <ul className="divide-y divide-line">
            {shownSheets.map((s, i) => (
              <li key={s.id}>
                <Link to={`/grammar/${s.id}`} className="flex min-h-16 items-center gap-3 px-5 py-3 transition hover:bg-surface-2">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft font-serif text-lg font-semibold">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">{s.title}</span>
                    {s.subtitle && <span className="block truncate text-sm text-ink-soft">{s.subtitle}</span>}
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {sheets.length > 6 && (
            <button onClick={() => setAllSheets(!allSheets)} className="flex min-h-12 w-full items-center justify-center border-t border-line text-sm font-semibold text-primary hover:bg-surface-2">
              {allSheets ? 'Show fewer' : `Show all ${sheets.length} sheets`}
            </button>
          )}
        </Card>
      )}

      {files.length > 0 && (
        <Card className={`overflow-hidden p-0 ${sheets.length ? 'mt-3' : ''}`}>
          <h3 className="px-5 pt-4 text-xs font-semibold uppercase tracking-wider text-ink-soft">Your files</h3>
          <ul className="divide-y divide-line">
            {shownFiles.map((f) => (
              <li key={f.id}>
                <FileRow f={f} from="/lessons#grammar" sub={`${kindLabels[f.kind]} · ${(f.lessonId && lessonTitles.get(f.lessonId)) || 'Library'}`} />
              </li>
            ))}
          </ul>
          {files.length > 5 && (
            <button onClick={() => setAllFiles(!allFiles)} className="flex min-h-12 w-full items-center justify-center border-t border-line text-sm font-semibold text-primary hover:bg-surface-2">
              {allFiles ? 'Show fewer' : `Show all ${files.length} files`}
            </button>
          )}
        </Card>
      )}

      {!files.length && (
        <button
          onClick={pick}
          disabled={busy}
          className={`flex min-h-20 w-full items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-4 text-left hover:bg-surface ${sheets.length ? 'mt-3' : ''}`}
        >
          {sheets.length ? (
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-masc-soft text-masc">
              <FileUp className="size-6" aria-hidden="true" />
            </span>
          ) : (
            <Art name="grammar" className="w-24 shrink-0" />
          )}
          <span>
            <span className="block font-semibold">Add your grammar files</span>
            <span className="block text-sm text-ink-soft">Word documents, PDFs or slides. Word files open right here, with their tables and colours.</span>
          </span>
        </button>
      )}
      {!sheets.length && (
        <p className="mt-3 px-1 text-sm text-ink-soft">
          Your grammar sheets (rules, tables, traps) come with the starter pack.{' '}
          <Link to="/settings#data" className="font-semibold text-primary">
            Import it
          </Link>
        </p>
      )}
      {input}
    </section>
  )
}

const monthLabel = (iso: string) => {
  const [y, m] = iso.split('-').map(Number)
  return capFirst(new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)))
}
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })

function AllLessons({
  lessons,
  mastery,
  photosBy,
  filesBy,
  wordsBy,
  onNew,
}: {
  lessons: Lesson[]
  mastery: Map<string, Mastery>
  photosBy: Map<string, Photo[]>
  filesBy: Map<string, LessonFile[]>
  wordsBy: Map<string, unknown[]>
  onNew: () => void
}) {
  const months = groupBy(lessons, (l) => l.date.slice(0, 7))
  return (
    <section id="all-lessons" className="scroll-mt-4" aria-labelledby="all-lessons-title">
      <SectionTitle action={<span className="text-sm text-ink-soft">{lessons.length}</span>}>
        <span id="all-lessons-title">All lessons</span>
      </SectionTitle>
      <div className="space-y-5">
        {[...months.entries()].map(([month, list]) => (
          <div key={month}>
            <h3 className="mb-2 px-1 font-serif text-lg font-semibold">{monthLabel(`${month}-01`)}</h3>
            <Card className="overflow-hidden p-0">
              <ul className="divide-y divide-line">
                {list.map((l) => {
                  const [y, m, d] = l.date.split('-').map(Number)
                  const ph = photosBy.get(l.id) ?? []
                  const mm = mastery.get(l.id)
                  return (
                    <li key={l.id}>
                      <Link to={`/lessons/${l.id}`} className="flex min-h-[4.75rem] items-center gap-4 px-4 py-3 transition hover:bg-surface-2 sm:px-5">
                        <span className="grid w-12 shrink-0 justify-items-center rounded-xl bg-surface-2 py-1.5 leading-none" aria-hidden="true">
                          <span className="font-serif text-xl font-semibold">{d}</span>
                          <span className="mt-1 text-[11px] font-semibold uppercase text-ink-soft">{weekday.format(new Date(y, m - 1, d))}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="sr-only">{lessonDateLabel(l.date)}: </span>
                          <span className="line-clamp-2 break-words font-semibold leading-snug">{l.title}</span>
                          <span className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
                            {countsLine(wordsBy.get(l.id)?.length ?? 0, ph.length, filesBy.get(l.id)?.length ?? 0, !!l.notes.trim())}
                          </span>
                          {mm && mm.total > 0 && <MasteryBar m={mm} className="mt-2 h-1.5 max-w-44" />}
                        </span>
                        {ph[0] && <img src={thumbUrl(ph[0])} alt="" className="size-12 shrink-0 rounded-xl border border-line object-cover" draggable={false} />}
                        <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Card>
          </div>
        ))}
      </div>
      <Button variant="secondary" className="mt-4 w-full" onClick={onNew}>
        <Plus className="size-5" aria-hidden="true" /> Log a lesson
      </Button>
    </section>
  )
}

const HIT_KIND: Record<Hit['kind'], string> = { lesson: 'Lesson', sheet: 'Grammar sheet', file: 'File' }

function SearchResults({ hits, query, lessonTitles }: { hits: Hit[]; query: string; lessonTitles: Map<string, string> }) {
  if (!hits.length) {
    return (
      <p className="mt-6 px-1 text-center text-[15px] text-ink-soft" role="status">
        Nothing found for “{query.trim()}”. Search looks in lesson titles and notes, grammar sheets, file names and the text inside Word files.
      </p>
    )
  }
  return (
    <>
      <p className="mb-2 mt-4 px-1 text-sm font-medium text-ink-soft" role="status">
        {plural(hits.length, 'match', 'matches')}
      </p>
      <Card className="overflow-hidden p-0">
        <ul className="divide-y divide-line">
          {hits.map((h) => (
            <li key={`${h.kind}-${h.id}`}>
              <Link to={h.to} state={{ from: '/lessons' }} className="flex gap-3 px-5 py-3.5 transition hover:bg-surface-2">
                {h.kind === 'file' && h.file ? (
                  <FileIcon kind={h.file.kind} />
                ) : (
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${h.kind === 'lesson' ? 'bg-primary-soft text-primary' : 'bg-accent-soft text-ink'}`}>
                    {h.kind === 'lesson' ? <GraduationCap className="size-5" aria-hidden="true" /> : <BookMarked className="size-5" aria-hidden="true" />}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{h.title}</span>
                  <span className="block text-xs font-medium text-ink-soft">
                    {h.kind === 'file' && h.file ? kindLabels[h.file.kind] : HIT_KIND[h.kind]}
                    {h.lessonId && lessonTitles.get(h.lessonId) ? ` · ${lessonTitles.get(h.lessonId)}` : ''}
                  </span>
                  {h.snippet && (
                    <span className="mt-1 block text-sm leading-relaxed text-ink-soft">
                      {h.snippet.before}
                      <mark className="rounded bg-accent-soft px-0.5 font-semibold text-ink">{h.snippet.match}</mark>
                      {h.snippet.after}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
