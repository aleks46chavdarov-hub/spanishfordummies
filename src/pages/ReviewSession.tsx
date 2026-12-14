import { Check, RotateCcw, Volume2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Art } from '../components/Art'
import { AccentBar } from '../components/AccentBar'
import { TypeChip } from '../components/WordRow'
import { Button } from '../components/ui'
import { checkSpanish, checkTranslation, type Check as AnswerCheck } from '../lib/answer'
import { db, type Entry } from '../lib/db'
import { spanishWithArticle, spokenForm } from '../lib/entries'
import { analyze, summaryLine } from '../lib/grammar'
import { usePrefs, type ReviewMode, type StudyLang } from '../lib/prefs'
import {
  buildLessonSession,
  buildSession,
  ensureCards,
  Grade,
  gradeLabels,
  previewIntervals,
  queueStats,
  rateCard,
  undoRating,
  type GradeValue,
  type Rated,
  type SessionItem,
} from '../lib/review'
import { canSpeak, speak } from '../lib/speech'
import { fold } from '../lib/text'

const langName: Record<StudyLang, string> = { bg: 'Bulgarian', en: 'English' }

const gradeStyle: Record<GradeValue, string> = {
  1: 'bg-danger-soft text-danger',
  2: 'bg-accent-soft text-ink',
  3: 'bg-success-soft text-success',
  4: 'bg-masc-soft text-masc',
}

/** What the learner must answer for this card, and what they see. */
function sides(item: SessionItem) {
  const { entry: e, card } = item
  const translation = e[card.lang] ?? ''
  return card.direction === 'from-es'
    ? { prompt: spanishWithArticle(e), promptLang: 'es', answer: translation, answerLang: card.lang }
    : { prompt: translation, promptLang: card.lang, answer: spanishWithArticle(e), answerLang: 'es' }
}

function shuffle<T>(a: T[]): T[] {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Four options: the right one plus three others, preferably of the same word type. */
function makeChoices(item: SessionItem, pool: Entry[]): string[] {
  const label = (e: Entry) => (item.card.direction === 'from-es' ? (e[item.card.lang] ?? '') : spanishWithArticle(e))
  const right = label(item.entry)
  const seen = new Set([fold(right)])
  const others = shuffle(pool.filter((e) => e.id !== item.entry.id && e[item.card.lang]?.trim()))
  others.sort((a, b) => Number(b.type === item.entry.type) - Number(a.type === item.entry.type))
  const picks: string[] = []
  for (const e of others) {
    const l = label(e)
    if (!l || seen.has(fold(l))) continue
    seen.add(fold(l))
    picks.push(l)
    if (picks.length === 3) break
  }
  return shuffle([right, ...picks])
}

const suggested = (c: AnswerCheck): GradeValue =>
  c.verdict === 'wrong' ? Grade.Again : c.verdict === 'almost' ? Grade.Hard : Grade.Good

/**
 * A review session: due cards and today's new words, scheduled by FSRS. No streaks, just today's cards.
 * With ?lesson=<id>: "Before class", a recap of that lesson's words whatever their schedule.
 */
export function ReviewSession() {
  const prefs = usePrefs()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const lessonId = params.get('lesson')
  const lesson = useLiveQuery(async () => (lessonId ? ((await db.lessons.get(lessonId)) ?? null) : null), [lessonId])
  // Where Close and Done go back to (the lesson, or the Review screen).
  const backTo = (useLocation().state as { from?: string } | null)?.from ?? '/review'
  const [queue, setQueue] = useState<SessionItem[] | null>(null)
  const [pool, setPool] = useState<Entry[]>([])
  const [history, setHistory] = useState<{ rated: Rated; item: SessionItem; grade: GradeValue }[]>([])
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState<{ more: number; minutes: number } | null>(null)
  const [round, setRound] = useState(0)
  const startedAt = useRef(0)

  // Build the session. Settings are read once per round, so changing them mid-session doesn't reshuffle the cards.
  useEffect(() => {
    let alive = true
    void (async () => {
      await ensureCards()
      const opts = { lang: prefs.studyLang, direction: prefs.direction, newPerDay: prefs.newPerDay, size: prefs.sessionSize }
      const [items, entries] = await Promise.all([
        lessonId ? buildLessonSession(lessonId, opts) : buildSession(opts),
        db.entries.toArray(),
      ])
      if (!alive) return
      startedAt.current = Date.now()
      setPool(entries)
      setHistory([])
      setSummary(null)
      setQueue(items)
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, lessonId])

  // When the queue runs out: how long it took, and is there more to do?
  useEffect(() => {
    if (!queue || queue.length) return
    let alive = true
    const opts = { lang: prefs.studyLang, direction: prefs.direction, newPerDay: prefs.newPerDay, size: prefs.sessionSize }
    // A lesson recap has no "keep going": it's the lesson's words, once.
    void (lessonId ? Promise.resolve({ due: 0, fresh: 0 }) : queueStats(opts)).then((q) => {
      if (alive) setSummary({ more: q.due + q.fresh, minutes: Math.max(1, Math.round((Date.now() - startedAt.current) / 60_000)) })
    })
    return () => {
      alive = false
    }
  }, [queue, lessonId, prefs.studyLang, prefs.direction, prefs.newPerDay, prefs.sessionSize])

  const rate = async (item: SessionItem, grade: GradeValue, elapsedMs: number) => {
    if (busy) return
    setBusy(true)
    try {
      const rated = await rateCard(item.card, grade, prefs.mode, elapsedMs)
      setHistory((h) => [...h, { rated, item, grade }])
      setQueue((q) => {
        const rest = (q ?? []).slice(1)
        return rated.again ? [...rest, { ...item, card: rated.card }] : rest
      })
    } finally {
      setBusy(false)
    }
  }

  const undo = async () => {
    const last = history.at(-1)
    if (!last || busy) return
    setBusy(true)
    try {
      await undoRating(last.rated)
      setSummary(null)
      setHistory((h) => h.slice(0, -1))
      setQueue((q) => [last.item, ...(q ?? []).filter((i) => i.card.id !== last.item.card.id)])
    } finally {
      setBusy(false)
    }
  }

  const label = lessonId ? `Before class · ${lesson?.title ?? ''}` : undefined

  if (!queue) {
    return (
      <Shell closeTo={backTo} label={label}>
        <div className="mt-24 flex flex-col items-center gap-3 text-ink-soft" role="status">
          <div className="size-10 animate-pulse rounded-full bg-surface-2" />
          Shuffling your cards…
        </div>
      </Shell>
    )
  }

  const done = history.length
  const total = done + queue.length
  const current = queue[0]

  if (!current) {
    // First answer per card: how many did you know straight away?
    const first = new Map<string, GradeValue>()
    for (const h of history) if (!first.has(h.item.card.id)) first.set(h.item.card.id, h.grade)
    const knew = [...first.values()].filter((g) => g >= Grade.Good).length
    const more = summary?.more ?? 0
    const minutes = summary?.minutes ?? 1
    const [title, text] = lessonId
      ? done
        ? ['¡Listo para la clase!', `${first.size} words from “${lesson?.title ?? 'this lesson'}” in ${minutes} min, ${knew} known straight away. ¡Suerte en clase!`]
        : ['Nothing to recap', `This lesson has no words with a ${langName[prefs.studyLang]} translation yet.`]
      : done
        ? ['¡Bien hecho!', `${first.size} cards in ${minutes} min, ${knew} known straight away. They'll come back right before you'd forget them.`]
        : ['All caught up', 'Nothing is due right now. New cards and reviews show up here when it’s time.']
    return (
      <Shell closeTo={backTo} label={label} onUndo={done ? () => void undo() : undefined}>
        <div className="animate-fade flex flex-1 flex-col items-center pt-6 text-center">
          <Art name="emptyReviewDone" className="w-56" />
          <h1 className="mt-4 font-serif text-[32px] font-semibold">{title}</h1>
          <p className="mt-2 max-w-xs text-[17px] leading-relaxed text-ink-soft">{text}</p>
          <div className="mt-auto flex w-full flex-col gap-2 pb-6 pt-8">
            {more > 0 && <Button onClick={() => setRound((r) => r + 1)}>Keep going · {Math.min(more, prefs.sessionSize)} more</Button>}
            <Button variant={more > 0 ? 'secondary' : 'primary'} onClick={() => navigate(backTo)}>
              Done
            </Button>
          </div>
        </div>
      </Shell>
    )
  }

  return (
    <Shell closeTo={backTo} label={label} progress={done / total} count={`${done + 1} / ${total}`} onUndo={done ? () => void undo() : undefined}>
      <CardView
        key={`${current.card.id}-${done}`}
        item={current}
        mode={prefs.mode}
        pool={pool}
        busy={busy}
        onRate={(g, ms) => void rate(current, g, ms)}
        onUndo={() => void undo()}
        onClose={() => navigate('/review')}
      />
    </Shell>
  )
}

/** One card. Keyed per card, so its state (revealed, typed answer…) starts fresh for every card. */
function CardView({
  item,
  mode,
  pool,
  busy,
  onRate,
  onUndo,
  onClose,
}: {
  item: SessionItem
  mode: ReviewMode
  pool: Entry[]
  busy: boolean
  onRate: (grade: GradeValue, elapsedMs: number) => void
  onUndo: () => void
  onClose: () => void
}) {
  const [shownAt] = useState(() => Date.now())
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')
  const [check, setCheck] = useState<AnswerCheck | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [intervals, setIntervals] = useState<Record<GradeValue, string> | null>(null)
  const [choices] = useState(() => (mode === 'choice' ? makeChoices(item, pool) : []))
  const inputRef = useRef<HTMLInputElement>(null)
  const s = sides(item)
  const { entry: e, card } = item
  const toEs = card.direction === 'to-es'

  useEffect(() => {
    let alive = true
    void previewIntervals(card).then((v) => alive && setIntervals(v))
    return () => {
      alive = false
    }
  }, [card])

  const reveal = () => {
    if (revealed) return
    if (mode === 'type') setCheck(toEs ? checkSpanish(typed, e) : checkTranslation(typed, s.answer, card.lang))
    setRevealed(true)
  }
  const choose = (option: string | undefined) => {
    if (revealed || !option) return
    setPicked(option)
    setCheck({ verdict: option === s.answer ? 'correct' : 'wrong' })
    setRevealed(true)
  }
  const rate = (g: GradeValue) => revealed && !busy && onRate(g, Date.now() - shownAt)

  // Desktop shortcuts: Space/Enter show the answer (then Space = suggested/Good), 1–4 rate or choose, Z undo, Esc close.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      if (ev.key === 'Escape') return onClose()
      if (ev.target instanceof HTMLInputElement && !revealed) return // typing; Enter submits the form
      if (!revealed) {
        if (mode === 'choice' && /^[1-4]$/.test(ev.key)) return choose(choices[Number(ev.key) - 1])
        if (mode === 'flip' && (ev.key === ' ' || ev.key === 'Enter')) {
          ev.preventDefault()
          reveal()
        }
        if (ev.key === 'z' || ev.key === 'u') onUndo()
        return
      }
      if (/^[1-4]$/.test(ev.key)) return rate(Number(ev.key) as GradeValue)
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault()
        rate(check ? suggested(check) : Grade.Good)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const otherLang = card.lang === 'bg' ? 'en' : 'bg'
  const example = e.exampleEs ? { es: e.exampleEs, tr: card.lang === 'bg' ? e.exampleBg : e.exampleEn } : null
  // "la casa → las casas", "Regular -ar verb · yo escucho": the grammar at a glance.
  const grammar = summaryLine(analyze(e))
  const isNew = card.fsrs.state === 0

  return (
    <div className="animate-fade flex flex-1 flex-col">
      {/* The card */}
      <section
        aria-label="Flashcard"
        className="mt-4 flex min-h-64 flex-col rounded-3xl border border-line bg-surface p-6 shadow-card"
        onClick={mode === 'flip' && !revealed ? reveal : undefined}
      >
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
          <span>{toEs ? `${langName[card.lang]} → Spanish` : `Spanish → ${langName[card.lang]}`}</span>
          {isNew && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 normal-case tracking-normal text-ink">New word</span>}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          {!toEs && <TypeChip e={e} />}
          <p lang={s.promptLang} className="mt-3 text-balance font-serif text-[34px] font-semibold leading-tight">
            {s.prompt}
          </p>
          {toEs && <p className="mt-2 text-sm text-ink-soft">{e.type === 'noun' ? 'noun · say it with el / la' : e.type}</p>}
          {!toEs && canSpeak && <SpeakButton text={spokenForm(e)} />}
        </div>

        {revealed && (
          <div className="animate-flip border-t border-dashed border-line pt-5 text-center">
            {check && <Verdict check={check} />}
            <p lang={s.answerLang} className="text-balance font-serif text-[28px] font-semibold leading-tight text-ink">
              <span className="hl">{s.answer}</span>
            </p>
            {toEs && canSpeak && <SpeakButton text={spokenForm(e)} />}
            {e[otherLang] && (
              <p className="mt-1 text-[15px] text-ink-soft" lang={otherLang}>
                {e[otherLang]}
              </p>
            )}
            {(grammar || example || e.notes) && (
              <div className="mt-4 space-y-2 rounded-2xl bg-surface-2 p-4 text-left text-[15px] leading-relaxed">
                {grammar && (
                  <p className="font-medium" lang="es">
                    {grammar}
                  </p>
                )}
                {example && (
                  <p>
                    <span lang="es" className="italic">
                      {example.es}
                    </span>
                    {example.tr && <span className="block text-ink-soft">{example.tr}</span>}
                  </p>
                )}
                {e.notes && <p className="text-ink-soft">{e.notes}</p>}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Answer area (thumb zone) */}
      <div className="mt-auto pb-4 pt-5">
        {!revealed && mode === 'flip' && (
          <Button className="w-full" onClick={reveal}>
            Show answer
          </Button>
        )}

        {!revealed && mode === 'type' && (
          <form
            onSubmit={(ev) => {
              ev.preventDefault()
              reveal()
            }}
          >
            <label htmlFor="answer" className="label">
              {toEs ? 'Write it in Spanish' : `Write it in ${langName[card.lang]}`}
            </label>
            <input
              id="answer"
              ref={inputRef}
              className="input"
              value={typed}
              onChange={(ev) => setTyped(ev.target.value)}
              lang={toEs ? 'es' : card.lang}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
            />
            {toEs && <AccentBar target={inputRef} value={typed} onChange={setTyped} />}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setCheck({ verdict: 'wrong' })
                  setRevealed(true)
                }}
              >
                I don't know
              </Button>
              <Button type="submit" disabled={!typed.trim()}>
                Check
              </Button>
            </div>
          </form>
        )}

        {mode === 'choice' && (
          <div className={`grid gap-2 ${revealed ? 'mb-4' : ''}`} role="group" aria-label="Choose the answer">
            {choices.map((o, i) => {
              const right = o === s.answer
              const style = !revealed
                ? 'border-line bg-surface hover:bg-surface-2'
                : right
                  ? 'border-success bg-success-soft text-success'
                  : o === picked
                    ? 'border-danger bg-danger-soft text-danger'
                    : 'border-line bg-surface text-ink-soft'
              return (
                <button
                  key={o}
                  lang={s.answerLang}
                  disabled={revealed}
                  onClick={() => choose(o)}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-2 text-left text-[16px] font-medium transition ${style}`}
                >
                  <span className="hidden text-xs font-bold text-ink-soft md:inline" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="flex-1">{o}</span>
                  {revealed && right && <Check className="size-5" aria-label="Right answer" />}
                </button>
              )
            })}
          </div>
        )}

        {revealed && (
          <>
            <p className="mb-2 text-center text-sm text-ink-soft" id="rate-hint">
              How well did you know it?
            </p>
            <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="rate-hint">
              {([1, 2, 3, 4] as GradeValue[]).map((g) => {
                const hint = check && suggested(check) === g
                return (
                  <button
                    key={g}
                    onClick={() => rate(g)}
                    disabled={busy}
                    aria-label={`${gradeLabels[g]}${intervals ? `, next in ${intervals[g]}` : ''}`}
                    className={`flex min-h-16 flex-col items-center justify-center rounded-2xl text-[15px] font-semibold transition active:scale-[0.97] ${gradeStyle[g]} ${
                      hint ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''
                    }`}
                  >
                    {gradeLabels[g]}
                    <span className="text-xs font-medium">{intervals?.[g] ?? '…'}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Verdict({ check }: { check: AnswerCheck }) {
  const text = {
    correct: '¡Correcto!',
    accent: 'Correct',
    almost: 'Almost',
    wrong: 'The answer is',
  }[check.verdict]
  const style = check.verdict === 'wrong' ? 'text-danger' : check.verdict === 'almost' ? 'text-ink' : 'text-success'
  return (
    <div className="mb-2" role="status">
      <p className={`text-sm font-bold uppercase tracking-[0.1em] ${style}`}>{text}</p>
      {check.note && <p className="mt-0.5 text-sm text-ink-soft">{check.note}</p>}
    </div>
  )
}

function SpeakButton({ text }: { text: string }) {
  return (
    <button
      onClick={(ev) => {
        ev.stopPropagation()
        speak(text)
      }}
      aria-label={`Listen: ${text}`}
      className="mx-auto mt-2 grid size-11 place-items-center rounded-full text-primary hover:bg-primary-soft"
    >
      <Volume2 className="size-6" strokeWidth={1.8} />
    </button>
  )
}

function Shell({
  children,
  progress,
  count,
  onUndo,
  closeTo = '/review',
  label,
}: {
  children: React.ReactNode
  progress?: number
  count?: string
  onUndo?: () => void
  closeTo?: string
  /** A line under the bar, e.g. "Before class · Lección 5". */
  label?: string
}) {
  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5">
      <div className="flex min-h-14 items-center gap-3">
        <Link to={closeTo} aria-label="Close review" className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
          <X className="size-6" />
        </Link>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${(progress ?? 0) * 100}%` }} />
        </div>
        {count && <span className="min-w-12 text-right text-sm font-semibold tabular-nums text-ink-soft">{count}</span>}
        <button
          onClick={onUndo}
          disabled={!onUndo}
          aria-label="Undo last answer"
          className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2 disabled:opacity-30"
        >
          <RotateCcw className="size-5" />
        </button>
      </div>
      {label && <p className="-mt-1 truncate text-center text-sm font-semibold text-ink-soft">{label}</p>}
      {children}
    </main>
  )
}
