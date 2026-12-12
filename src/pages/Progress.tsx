import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Art } from '../components/Art'
import { useSheet } from '../components/sheet-context'
import { Card, PageHeader, SectionTitle } from '../components/ui'
import { capFirst, isSameDay, monthGrid, spanishLongDate } from '../lib/dates'
import { db, type Entry, type Lesson, type ReviewLog } from '../lib/db'
import { spanishWithArticle } from '../lib/entries'
import { todayIso } from '../lib/lessons'
import { setPrefs, usePrefs } from '../lib/prefs'
import {
  BANDS,
  COURSE_LEVELS,
  courseFill,
  courseLevelLabel,
  daySummary,
  masteryByLesson,
  retention,
  statusByEntry,
  trickyWords,
  vocabBand,
  type CourseLevel,
  type Mastery,
} from '../lib/progress'

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] // Spanish initials, Monday first
const DAY = 86_400_000
const dayName = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })
const pct = (x: number) => `${Math.round(x * 100)}%`

function group<T>(items: T[] | undefined, key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>()
  items?.forEach((t) => {
    const k = key(t)
    const list = m.get(k)
    if (list) list.push(t)
    else m.set(k, [t])
  })
  return m
}

export function Progress() {
  const [today] = useState(() => new Date())
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const [selected, setSelected] = useState(() => todayIso(today))
  const entries = useLiveQuery(() => db.entries.toArray(), [])
  const lessons = useLiveQuery(() => db.lessons.orderBy('date').reverse().toArray(), [])
  const cards = useLiveQuery(() => db.cards.toArray(), [])
  const logs = useLiveQuery(() => db.reviewLogs.toArray(), [])

  const status = useMemo(() => statusByEntry(cards ?? []), [cards])
  const known = useMemo(() => [...status.values()].filter((s) => s === 'known').length, [status])
  const recent = useMemo(() => retention(logs ?? [], today.getTime() - 30 * DAY), [logs, today])

  // Per day (yyyy-mm-dd): lessons logged, words added, cards reviewed.
  const lessonsByDay = useMemo(() => group(lessons, (l) => l.date), [lessons])
  const wordsByDay = useMemo(() => group(entries, (e) => todayIso(new Date(e.createdAt))), [entries])
  const logsByDay = useMemo(() => group(logs, (l) => todayIso(new Date(l.reviewedAt))), [logs])

  const days = monthGrid(cursor.y, cursor.m)
  const monthLabel = capFirst(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(cursor.y, cursor.m, 1)),
  )
  const shift = (n: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  return (
    <>
      <PageHeader title="Progress" subtitle="Tu progreso" action={<Art name="onboardingProgress" className="-mb-2 w-20 shrink-0 md:w-24" />} />

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={entries?.length} label="Words" to="/notebook" />
        <Stat value={entries && known} label="Known" to="/notebook?status=known" />
        <Stat value={lessons?.length} label="Lessons" to="/lessons" />
        <Stat
          value={logs && (recent.pct === undefined ? '–' : pct(recent.pct))}
          label="Remembered"
          hint={recent.reviews ? `of ${recent.reviews} reviews in the last 30 days` : 'once you have reviewed cards for a few days'}
        />
      </div>

      <SectionTitle>Calendar</SectionTitle>
      <Card className="px-3 sm:px-5">
        <div className="mb-3 flex items-center justify-between px-1">
          <button onClick={() => shift(-1)} aria-label="Previous month" className="grid size-11 place-items-center rounded-full hover:bg-surface-2">
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="font-serif text-lg font-semibold" aria-live="polite">
            {monthLabel}
          </h2>
          <button onClick={() => shift(1)} aria-label="Next month" className="grid size-11 place-items-center rounded-full hover:bg-surface-2">
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdays.map((w) => (
            <div key={w} className="pb-2 text-xs font-semibold text-ink-soft" aria-hidden="true">
              {w}
            </div>
          ))}
          {days.map((d) => {
            const key = d.toISOString()
            if (d.getMonth() !== cursor.m) return <div key={key} aria-hidden="true" />
            const iso = todayIso(d)
            const isToday = isSameDay(d, today)
            const lesson = lessonsByDay.has(iso)
            const words = wordsByDay.get(iso)?.length ?? 0
            const reviews = logsByDay.get(iso)?.length ?? 0
            const label = [
              dayName.format(d),
              lesson && 'lesson',
              words && `${words} words added`,
              reviews && `${reviews} cards reviewed`,
            ]
              .filter(Boolean)
              .join(', ')
            const isSelected = iso === selected
            return (
              <button
                key={key}
                onClick={() => setSelected(iso)}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                aria-label={label}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl text-[15px] transition md:aspect-auto md:h-12 ${
                  isToday ? 'bg-primary font-semibold text-on-primary' : 'text-ink hover:bg-surface-2'
                } ${isSelected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
              >
                {d.getDate()}
                <span className="mt-0.5 flex h-1.5 gap-0.5" aria-hidden="true">
                  {lesson && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-primary'}`} />}
                  {words > 0 && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-accent'}`} />}
                  {reviews > 0 && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-success'}`} />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-ink-soft">
          <Legend className="bg-primary" label="Lesson" />
          <Legend className="bg-accent" label="Words added" />
          <Legend className="bg-success" label="Reviewed" />
        </div>
        <DayDetails
          iso={selected}
          isToday={selected === todayIso(today)}
          lessons={lessonsByDay.get(selected) ?? []}
          words={wordsByDay.get(selected) ?? []}
          logs={logsByDay.get(selected) ?? []}
          hasWords={!!entries?.length}
        />
      </Card>

      <SectionTitle>Level</SectionTitle>
      <LevelCard known={entries === undefined ? undefined : known} />

      <ByLesson lessons={lessons} mastery={entries && masteryByLesson(entries, status)} />

      <TrickyWords entries={entries} cards={cards} logs={logs} now={today.getTime()} />
    </>
  )
}

function Stat({ value, label, to, hint }: { value?: number | string; label: string; to?: string; hint?: string }) {
  const body = (
    <>
      <div className="font-serif text-3xl font-semibold">{value ?? '–'}</div>
      <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</div>
      {hint && <div className="mt-1 text-xs leading-snug text-ink-soft">{hint}</div>}
    </>
  )
  const box = 'block h-full rounded-3xl border border-line bg-surface px-4 py-4 text-center shadow-card'
  return to ? (
    <Link to={to} className={`${box} transition hover:bg-surface-2`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2.5 rounded-full ${className}`} aria-hidden="true" />
      {label}
    </span>
  )
}

function DayDetails({
  iso,
  isToday,
  lessons,
  words,
  logs,
  hasWords,
}: {
  iso: string
  isToday: boolean
  lessons: Lesson[]
  words: Entry[]
  logs: ReviewLog[]
  hasWords: boolean
}) {
  const [y, m, d] = iso.split('-').map(Number)
  const review = daySummary(logs)
  const empty = !lessons.length && !words.length && !logs.length
  const shown = words.slice(0, 12)
  return (
    <div className="mt-4 border-t border-line px-1 pt-4" aria-live="polite">
      <h3 className="font-serif text-lg font-semibold">{isToday ? `Hoy · ${spanishLongDate(new Date(y, m - 1, d))}` : spanishLongDate(new Date(y, m - 1, d))}</h3>
      {empty ? (
        <p className="mt-1 text-sm text-ink-soft">
          {isToday ? (
            <>
              Nothing yet today.{' '}
              <Link to={hasWords ? '/review' : '/notebook'} className="font-semibold text-primary">
                {hasWords ? 'A short review?' : 'Add your first words'}
              </Link>
            </>
          ) : (
            'A quiet day. Tap a day with dots to see what you did.'
          )}
        </p>
      ) : (
        <ul className="mt-2 space-y-3 text-[15px]">
          {lessons.map((l) => (
            <li key={l.id} className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              <span>
                Lesson:{' '}
                <Link to={`/lessons/${l.id}`} className="font-semibold text-primary underline-offset-2 hover:underline">
                  {l.title}
                </Link>
              </span>
            </li>
          ))}
          {words.length > 0 && (
            <li className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span className="min-w-0">
                {words.length} {words.length === 1 ? 'word' : 'words'} added
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {shown.map((e) => (
                    <span key={e.id} lang="es" className="rounded-lg bg-surface-2 px-2 py-0.5 text-sm">
                      {spanishWithArticle(e)}
                    </span>
                  ))}
                  {words.length > shown.length && (
                    <span className="px-1 py-0.5 text-sm text-ink-soft">+{words.length - shown.length} more</span>
                  )}
                </span>
              </span>
            </li>
          )}
          {review.cards > 0 && (
            <li className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
              <span>
                {review.cards} {review.cards === 1 ? 'card' : 'cards'} reviewed · {pct(review.pct ?? 0)} remembered · about{' '}
                {review.minutes} min
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function LevelCard({ known }: { known?: number }) {
  const { courseLevel } = usePrefs()
  const fill = courseFill(courseLevel)
  const vocab = vocabBand(known ?? 0)
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Course level</span>
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold">estimate</span>
      </div>
      <label className="relative mt-1 inline-flex items-center">
        <span className="sr-only">Course level</span>
        <select
          value={courseLevel}
          onChange={(e) => setPrefs({ courseLevel: e.target.value as CourseLevel })}
          className="min-h-11 cursor-pointer appearance-none rounded-xl bg-transparent pr-8 font-serif text-xl font-semibold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {COURSE_LEVELS.map((l) => (
            <option key={l} value={l}>
              {courseLevelLabel(l)}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-1 size-5 text-ink-soft" aria-hidden="true" />
      </label>
      <div className="mt-3 grid grid-cols-6 gap-1.5" aria-hidden="true">
        {BANDS.map((b, i) => (
          <div key={b} className="text-center">
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-primary" style={{ width: pct(fill[i]) }} />
            </div>
            <div className="mt-1.5 text-xs font-semibold text-ink-soft">{b}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        From your notes (Modules 1–2). Tap the level to change it as your course moves on.
      </p>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Words you know</span>
          <span className="text-sm font-semibold">
            {known ?? '–'} · {vocab.band} range
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-label={`Known words towards the ${vocab.next ?? vocab.band} range`}
          aria-valuenow={Math.round(vocab.pct * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-success" style={{ width: pct(Math.max(vocab.pct, known ? 0.02 : 0)) }} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {vocab.next
            ? `About ${vocab.toNext.toLocaleString('en-GB')} more known words to reach the usual ${vocab.next} vocabulary.`
            : 'A C2-sized vocabulary. ¡Enhorabuena!'}{' '}
          A word counts as known once the app expects you to remember it for 3+ weeks.
        </p>
      </div>
    </Card>
  )
}

function ByLesson({ lessons, mastery }: { lessons?: Lesson[]; mastery?: Map<string, Mastery> }) {
  const [all, setAll] = useState(false)
  const list = (lessons ?? []).filter((l) => mastery?.get(l.id)?.total)
  if (!list.length) return null
  const shown = all ? list : list.slice(0, 5)
  return (
    <>
      <SectionTitle>By lesson</SectionTitle>
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {shown.map((l) => {
            const s = mastery!.get(l.id)!
            return (
              <li key={l.id}>
                <Link to={`/lessons/${l.id}`} className="block px-5 py-4 transition hover:bg-surface-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-semibold">{l.title}</span>
                    <span className="shrink-0 text-sm text-ink-soft">
                      {s.known} of {s.total} known
                    </span>
                  </div>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                    <div className="bg-success" style={{ width: pct(s.known / s.total) }} />
                    <div className="bg-accent" style={{ width: pct(s.learning / s.total) }} />
                  </div>
                  <span className="sr-only">
                    , {s.learning} learning, {s.new} new
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-ink-soft">
          <span className="flex gap-4">
            <Legend className="bg-success" label="Known" />
            <Legend className="bg-accent" label="Learning" />
            <Legend className="bg-surface-2 border border-line" label="New" />
          </span>
          {list.length > 5 && (
            <button onClick={() => setAll(!all)} className="min-h-11 text-sm font-semibold text-primary">
              {all ? 'Show fewer' : `Show all ${list.length}`}
            </button>
          )}
        </div>
      </Card>
    </>
  )
}

function TrickyWords({
  entries,
  cards,
  logs,
  now,
}: {
  entries?: Entry[]
  cards?: Parameters<typeof trickyWords>[0]
  logs?: ReviewLog[]
  now: number
}) {
  const { openWord } = useSheet()
  const { studyLang } = usePrefs()
  const tricky = useMemo(() => (cards && logs ? trickyWords(cards, logs, now) : []), [cards, logs, now])
  const byId = useMemo(() => new Map(entries?.map((e) => [e.id, e])), [entries])
  if (!logs?.length) return null
  const rows = tricky.flatMap((t) => {
    const e = byId.get(t.entryId)
    return e ? [{ t, e }] : []
  })
  return (
    <>
      <SectionTitle>Tricky words</SectionTitle>
      {rows.length === 0 ? (
        <Card>
          <p className="text-sm leading-relaxed text-ink-soft">
            No tricky words right now. Words you forget a few times will show up here, so you can give them extra attention.
          </p>
        </Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {rows.map(({ t, e }) => {
              const times = t.forgot + t.lapses
              return (
                <li key={e.id}>
                  <button
                    onClick={() => openWord(e.id)}
                    className="flex min-h-15 w-full items-center gap-3 px-5 py-2.5 text-left transition hover:bg-surface-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-semibold" lang="es">
                        {spanishWithArticle(e)}
                      </span>
                      <span className="block truncate text-sm text-ink-soft">
                        {(studyLang === 'bg' ? e.bg : e.en) ?? e.bg ?? e.en}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-danger">
                      forgot {times}×
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-ink-soft">
            Tip: add an example sentence or a memory trick to a tricky word (tap it). The app already shows them more often.
          </p>
        </Card>
      )}
    </>
  )
}
