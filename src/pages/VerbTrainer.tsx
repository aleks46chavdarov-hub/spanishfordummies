import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AccentBar } from '../components/AccentBar'
import { Art } from '../components/Art'
import { PracticeFrame as Frame } from '../components/PracticeFrame'
import { Button, Card } from '../components/ui'
import {
  checkForm,
  conjugate,
  CORE_VERBS,
  groupLabels,
  PERSONS,
  PERSONS_BG,
  type Conjugation,
  type FormVerdict,
  type VerbGroup,
} from '../lib/conjugate'
import { db } from '../lib/db'
import { usePrefs } from '../lib/prefs'
import { canSpeak, speak } from '../lib/speech'
import { logPractice } from '../lib/practiceLog'
import { fixLookalikes, hasCyrillic } from '../lib/text'

type Filter = VerbGroup | 'reflexive'
type TrainerMode = 'one' | 'table'
const FILTERS: Filter[] = ['regular', 'reflexive', 'stem', 'zco', 'go', 'irregular']
const filterLabels: Record<Filter, string> = { ...groupLabels, reflexive: 'Reflexive' }
const ROUNDS = 10

interface Verb {
  c: Conjugation
  meaning: string
}
interface Task {
  verb: Verb
  /** One person (one-form mode) or all six (table mode). */
  persons: number[]
}
interface Result {
  task: Task
  answers: string[]
  verdicts: FormVerdict[]
}

const ok = (v: FormVerdict) => v === 'correct' || v === 'accent'
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Present-tense conjugation drills, with the learner's own verbs plus a core set. */
export function VerbTrainer() {
  const { studyLang } = usePrefs()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // ?group= comes from "Practise verbs like this" on a word's page.
  const [filters, setFilters] = useState<Set<Filter>>(() => {
    const g = params.get('group') as Filter | null
    return new Set(g && FILTERS.includes(g) ? [g] : FILTERS)
  })
  const [mode, setMode] = useState<TrainerMode>('one')
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [results, setResults] = useState<Result[]>([])

  const notebookVerbs = useLiveQuery(() => db.entries.where('type').equals('verb').toArray(), [])
  // ?lesson= comes from "This lesson's verbs" on the Lessons page: only that lesson's verbs.
  const [lessonId, setLessonId] = useState(() => params.get('lesson'))
  const lesson = useLiveQuery(() => (lessonId ? db.lessons.get(lessonId) : undefined), [lessonId])
  const verbs = useMemo<Verb[]>(() => {
    const out = new Map<string, Verb>()
    for (const e of notebookVerbs ?? []) {
      if (lessonId && e.lessonId !== lessonId) continue
      const c = conjugate(e.spanish)
      if (c && !e.archived) out.set(c.infinitive, { c, meaning: (studyLang === 'bg' ? e.bg : e.en) ?? e.bg ?? e.en ?? '' })
    }
    if (!lessonId || !out.size) {
      for (const v of CORE_VERBS) {
        const c = conjugate(v.es)
        if (c && !out.has(c.infinitive)) out.set(c.infinitive, { c, meaning: studyLang === 'bg' ? v.bg : v.en })
      }
    }
    return [...out.values()]
  }, [notebookVerbs, studyLang, lessonId])
  const fromLesson = !!lessonId && !!lesson && verbs.length > 0 && (notebookVerbs ?? []).some((e) => e.lessonId === lessonId)

  const matches = (v: Verb) => filters.has(v.c.group) || (filters.has('reflexive') && v.c.reflexive)
  const pool = verbs.filter(matches)
  const countOf = (f: Filter) => verbs.filter((v) => (f === 'reflexive' ? v.c.reflexive : v.c.group === f)).length

  const start = () => {
    const n = mode === 'one' ? ROUNDS : 5
    const list: Task[] = []
    let last = ''
    for (let i = 0; i < n; i++) {
      let verb = pick(pool)
      if (pool.length > 1) while (verb.c.infinitive === last) verb = pick(pool)
      last = verb.c.infinitive
      list.push({ verb, persons: mode === 'one' ? [Math.floor(Math.random() * 6)] : [0, 1, 2, 3, 4, 5] })
    }
    setResults([])
    setTasks(list)
  }

  const toggle = (f: Filter) =>
    setFilters((s) => {
      const n = new Set(s)
      if (n.has(f)) n.delete(f)
      else n.add(f)
      return n
    })

  if (tasks) {
    const i = results.length
    if (i >= tasks.length) return <Summary results={results} onAgain={start} onDone={() => setTasks(null)} />
    return (
      <Frame progress={i / tasks.length} count={`${i + 1} / ${tasks.length}`} onClose={() => setTasks(null)}>
        <Drill
          key={i}
          task={tasks[i]}
          onDone={(r) => {
            setResults((rs) => [...rs, r])
            for (const v of r.verdicts) void logPractice(`verb:${r.task.verb.c.group}`, ok(v))
          }}
        />
      </Frame>
    )
  }

  return (
    <Frame onClose={() => navigate('/review')}>
      <div className="animate-fade pb-8">
        <div className="flex items-center gap-4">
          <Art name="verbs" className="w-24 shrink-0" />
          <div>
            <h1 className="font-serif text-[28px] font-semibold leading-tight">Verb trainer</h1>
            <p className="mt-1 text-[15px] text-ink-soft">Present tense, yo … ellos (with vosotros).</p>
          </div>
        </div>

        <h2 className="label mt-8">Which verbs</h2>
        {fromLesson && (
          <p className="mb-3 flex flex-wrap items-center gap-x-3 text-[15px]">
            <span>
              From <b>{lesson!.title}</b>
            </span>
            <button onClick={() => setLessonId(null)} className="min-h-9 font-semibold text-primary">
              Use all verbs
            </button>
          </p>
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Verb groups">
          {FILTERS.map((f) => (
            <button
              key={f}
              aria-pressed={filters.has(f)}
              onClick={() => toggle(f)}
              disabled={!countOf(f)}
              className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition disabled:opacity-40 ${
                filters.has(f) ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-soft'
              }`}
            >
              {filterLabels[f]} <span className="font-medium opacity-80">· {countOf(f)}</span>
            </button>
          ))}
        </div>

        <h2 className="label mt-6">How</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Practice mode">
          {(
            [
              ['one', 'One form', `${ROUNDS} quick questions`],
              ['table', 'Whole table', '5 verbs, all six forms'],
            ] as const
          ).map(([v, title, sub]) => (
            <button
              key={v}
              role="radio"
              aria-checked={mode === v}
              onClick={() => setMode(v)}
              className={`rounded-2xl border p-4 text-left transition ${mode === v ? 'border-primary bg-primary-soft' : 'border-line bg-surface'}`}
            >
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-ink-soft">{sub}</span>
            </button>
          ))}
        </div>

        <Button className="mt-8 w-full" disabled={!pool.length} onClick={start}>
          Start · {pool.length} {pool.length === 1 ? 'verb' : 'verbs'}
        </Button>
        <p className="mt-3 text-center text-sm text-ink-soft">{fromLesson ? 'Only this lesson’s verbs.' : 'Your notebook’s verbs, plus a few essential ones.'}</p>
      </div>
    </Frame>
  )
}

function Drill({ task, onDone }: { task: Task; onDone: (r: Result) => void }) {
  const { verb, persons } = task
  const [answers, setAnswers] = useState<string[]>(() => persons.map(() => ''))
  const [verdicts, setVerdicts] = useState<FormVerdict[] | null>(null)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const [focused, setFocused] = useState(0)
  const [focusEl, setFocusEl] = useState<HTMLInputElement | null>(null)
  const single = persons.length === 1

  const check = () => setVerdicts(persons.map((p, i) => checkForm((hasCyrillic(answers[i]) && fixLookalikes(answers[i])) || answers[i], verb.c.forms[p])))
  const set = (i: number, v: string) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))
  const allOk = verdicts?.every(ok)

  return (
    <form
      className="animate-fade flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (!verdicts) check()
        else onDone({ task, answers, verdicts })
      }}
    >
      <Card className="mt-4 text-center">
        <p lang="es" className="font-serif text-[34px] font-semibold leading-tight">
          {verb.c.infinitive}
        </p>
        <p className="mt-1 text-[15px] text-ink-soft">{verb.meaning}</p>
        {single && (
          <p className="mt-4 inline-flex flex-wrap items-baseline justify-center gap-x-2 rounded-2xl bg-accent-soft px-4 py-2">
            <span lang="es" className="text-lg font-semibold">
              {PERSONS[persons[0]]}
            </span>
            <span className="text-sm text-ink-soft">{PERSONS_BG[persons[0]]}</span>
          </p>
        )}
      </Card>

      <div className="mt-5 space-y-2">
        {persons.map((p, i) => {
          const v = verdicts?.[i]
          return (
            <div key={p} className={single ? '' : 'grid grid-cols-[7.5rem_1fr] items-center gap-3'}>
              <label htmlFor={`form-${p}`} className={single ? 'label' : 'text-[15px] font-semibold text-ink-soft'} lang="es">
                {single ? 'Your answer' : PERSONS[p].split(' / ')[0]}
              </label>
              <div>
                <input
                  id={`form-${p}`}
                  ref={(el) => {
                    refs.current[i] = el
                  }}
                  className={`input ${v ? (ok(v) ? 'border-success' : 'border-danger') : ''}`}
                  lang="es"
                  value={answers[i]}
                  onChange={(e) => set(i, e.target.value)}
                  onFocus={(e) => {
                    setFocused(i)
                    setFocusEl(e.currentTarget)
                  }}
                  readOnly={!!verdicts}
                  autoFocus={i === 0}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint={i === persons.length - 1 ? 'done' : 'next'}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !verdicts && i < persons.length - 1) {
                      e.preventDefault()
                      refs.current[i + 1]?.focus()
                    }
                  }}
                />
                {v && !ok(v) && (
                  <p className="mt-1 text-sm font-semibold text-danger" role="status">
                    {v === 'pronoun' ? 'Add the pronoun: ' : ''}
                    <span lang="es">{verb.c.forms[p]}</span>
                  </p>
                )}
                {v === 'accent' && (
                  <p className="mt-1 text-sm text-ink-soft" role="status">
                    Mind the accent: <span lang="es">{verb.c.forms[p]}</span>
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {!verdicts && (
        <AccentBar
          target={{ current: focusEl }}
          value={answers[focused] ?? ''}
          onChange={(v) => set(focused, v)}
        />
      )}

      {verdicts && (
        <Card className="animate-flip mt-5">
          <p className={`font-semibold ${allOk ? 'text-success' : 'text-ink'}`} role="status">
            {allOk ? '¡Correcto!' : 'Here is the full table'}
          </p>
          <table className="mt-3 w-full text-[15px]">
            <tbody>
              {verb.c.forms.map((f, p) => (
                <tr key={p} className={persons.length === 1 && persons[0] === p ? 'bg-accent-soft' : ''}>
                  <th scope="row" className="w-36 py-1 pl-2 text-left font-medium text-ink-soft" lang="es">
                    {PERSONS[p].split(' / ')[0]}
                  </th>
                  <td className="py-1 pr-2 font-semibold" lang="es">
                    {f}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{verb.c.rule}</p>
          {canSpeak && (
            <button
              type="button"
              onClick={() => speak(verb.c.forms.join(', '))}
              className="mt-2 min-h-11 text-sm font-semibold text-primary"
            >
              Listen to all forms
            </button>
          )}
        </Card>
      )}

      <div className="mt-auto pb-4 pt-6">
        <Button type="submit" className="w-full" disabled={!verdicts && answers.every((a) => !a.trim())}>
          {verdicts ? 'Next' : 'Check'}
        </Button>
      </div>
    </form>
  )
}

function Summary({ results, onAgain, onDone }: { results: Result[]; onAgain: () => void; onDone: () => void }) {
  const total = results.reduce((n, r) => n + r.verdicts.length, 0)
  const right = results.reduce((n, r) => n + r.verdicts.filter(ok).length, 0)
  const mistakes = results.flatMap((r) =>
    r.verdicts.flatMap((v, i) => (ok(v) ? [] : [{ verb: r.task.verb.c.infinitive, person: r.task.persons[i], form: r.task.verb.c.forms[r.task.persons[i]] }])),
  )
  return (
    <Frame onClose={onDone}>
      <div className="animate-fade flex flex-1 flex-col items-center pt-4 text-center">
        <Art name="verbs" className="w-40" />
        <h1 className="mt-3 font-serif text-[32px] font-semibold">{right === total ? '¡Perfecto!' : right >= total * 0.7 ? '¡Muy bien!' : '¡Ánimo! Practice makes perfect'}</h1>
        <p className="mt-1 text-[17px] text-ink-soft">
          {right} of {total} forms right
        </p>
        {mistakes.length > 0 && (
          <Card className="mt-6 w-full text-left">
            <h2 className="label">To look at again</h2>
            <ul className="divide-y divide-line">
              {mistakes.map((m, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 py-2" lang="es">
                  <span className="text-ink-soft">
                    {m.verb} · {PERSONS[m.person].split(' / ')[0]}
                  </span>
                  <span className="font-semibold">{m.form}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <div className="mt-auto flex w-full flex-col gap-2 pb-6 pt-8">
          <Button onClick={onAgain}>Practice again</Button>
          <Button variant="secondary" onClick={onDone}>
            Change verbs
          </Button>
        </div>
      </div>
    </Frame>
  )
}
