import { Volume2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AccentBar } from '../components/AccentBar'
import { Art } from '../components/Art'
import { PracticeFrame } from '../components/PracticeFrame'
import { Button, Card, Segmented } from '../components/ui'
import {
  checkNumberDigits,
  checkNumberWords,
  checkTime,
  formatNumber,
  numberToSpanish,
  timeToSpanish,
  type NumCheck,
} from '../lib/numbers'
import { canSpeak, speak } from '../lib/speech'
import { logPractice } from '../lib/practiceLog'

type Mode = 'words' | 'digits' | 'time'
type Range = '20' | '100' | '1000' | '12000'
const ROUNDS = 10

interface Task {
  n?: number
  h?: number
  m?: number
}
interface Result {
  task: Task
  answer: string
  check: NumCheck
}

const right = (c: NumCheck) => c.verdict === 'correct' || c.verdict === 'accent' || c.verdict === 'note'
const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

/** Numbers spread over sizes, so 0–12 000 isn't almost all four-digit numbers. */
function randomNumber(range: Range): number {
  const buckets: [number, number][] = [
    [0, 20],
    [21, 100],
    [101, 999],
    [1000, 12000],
  ].filter(([lo]) => lo <= Number(range)) as [number, number][]
  const [lo, hi] = buckets[rand(0, buckets.length - 1)]
  const n = rand(lo, Math.min(hi, Number(range)))
  // Now and then a round number (100, 500, 2000…): those are the tricky ones.
  if (n > 100 && Math.random() < 0.25) return n >= 1000 ? Math.round(n / 1000) * 1000 : Math.round(n / 100) * 100
  return n
}

const expectedText = (mode: Mode, t: Task) =>
  mode === 'time' ? `${timeToSpanish(t.h!, t.m!).text} ${timeToSpanish(t.h!, t.m!).dayPart}` : mode === 'words' ? numberToSpanish(t.n!) : formatNumber(t.n!)
const spoken = (mode: Mode, t: Task) => (mode === 'time' ? expectedText(mode, t) : numberToSpanish(t.n!))
const pad = (n: number) => String(n).padStart(2, '0')

/** Numbers & time: write numbers in Spanish, read them back as digits, and tell the time the Spanish way. */
export function NumbersTrainer() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(() => (['words', 'digits', 'time'].includes(params.get('mode') ?? '') ? (params.get('mode') as Mode) : 'words'))
  const [range, setRange] = useState<Range>('100')
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [results, setResults] = useState<Result[]>([])

  const start = () => {
    const list: Task[] = []
    for (let i = 0; i < ROUNDS; i++) list.push(mode === 'time' ? { h: rand(0, 23), m: rand(0, 11) * 5 } : { n: randomNumber(range) })
    setResults([])
    setTasks(list)
  }

  if (tasks) {
    const i = results.length
    if (i >= tasks.length) {
      const score = results.filter((r) => right(r.check)).length
      const misses = results.filter((r) => !right(r.check))
      return (
        <PracticeFrame onClose={() => setTasks(null)}>
          <div className="animate-fade flex flex-1 flex-col items-center pt-4 text-center">
            <Art name="numbersTime" className="w-40" />
            <h1 className="mt-3 font-serif text-[32px] font-semibold">
              {score === ROUNDS ? '¡Perfecto!' : score >= 7 ? '¡Muy bien!' : '¡Ánimo! Practice makes perfect'}
            </h1>
            <p className="mt-1 text-[17px] text-ink-soft">
              {score} of {ROUNDS} right
            </p>
            {misses.length > 0 && (
              <Card className="mt-6 w-full text-left">
                <h2 className="label">To look at again</h2>
                <ul className="divide-y divide-line">
                  {misses.map((r, k) => (
                    <li key={k} className="flex items-baseline justify-between gap-3 py-2">
                      <span className="text-ink-soft">{mode === 'time' ? `${pad(r.task.h!)}:${pad(r.task.m!)}` : formatNumber(r.task.n!)}</span>
                      <span lang="es" className="text-right font-semibold">
                        {mode === 'digits' ? numberToSpanish(r.task.n!) : expectedText(mode, r.task)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <div className="mt-auto flex w-full flex-col gap-2 pb-6 pt-8">
              <Button onClick={start}>Practice again</Button>
              <Button variant="secondary" onClick={() => setTasks(null)}>
                Change
              </Button>
            </div>
          </div>
        </PracticeFrame>
      )
    }
    return (
      <PracticeFrame progress={i / tasks.length} count={`${i + 1} / ${tasks.length}`} onClose={() => setTasks(null)}>
        <Drill
          key={i}
          mode={mode}
          task={tasks[i]}
          onDone={(r) => {
            setResults((rs) => [...rs, r])
            void logPractice(`num:${mode}`, right(r.check))
          }}
        />
      </PracticeFrame>
    )
  }

  return (
    <PracticeFrame onClose={() => navigate('/review')}>
      <div className="animate-fade pb-8">
        <div className="flex items-center gap-4">
          <Art name="numbersTime" className="w-24 shrink-0" />
          <div>
            <h1 className="font-serif text-[28px] font-semibold leading-tight">Numbers & time</h1>
            <p className="mt-1 text-[15px] text-ink-soft">Endless practice, checked for you.</p>
          </div>
        </div>

        <h2 className="label mt-8">What to practise</h2>
        <div className="grid gap-2" role="radiogroup" aria-label="What to practise">
          {(
            [
              ['words', 'Write the number', '345 → trescientos cuarenta y cinco'],
              ['digits', 'Read the number', 'trescientos cuarenta y cinco → 345'],
              ['time', 'Tell the time', '16:45 → Son las cinco menos cuarto'],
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
              <span className="block text-sm text-ink-soft" lang="es">
                {sub}
              </span>
            </button>
          ))}
        </div>

        {mode !== 'time' && (
          <>
            <h2 className="label mt-6">Numbers up to</h2>
            <Segmented<Range>
              label="Numbers up to"
              value={range}
              onChange={setRange}
              options={[
                { value: '20', label: '20' },
                { value: '100', label: '100' },
                { value: '1000', label: '1000' },
                { value: '12000', label: '12 000' },
              ]}
            />
          </>
        )}

        <Button className="mt-8 w-full" onClick={start}>
          Start · {ROUNDS} questions
        </Button>
      </div>
    </PracticeFrame>
  )
}

function Drill({ mode, task, onDone }: { mode: Mode; task: Task; onDone: (r: Result) => void }) {
  const [answer, setAnswer] = useState('')
  const [check, setCheck] = useState<NumCheck | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const grade = () =>
    setCheck(
      mode === 'time' ? checkTime(answer, task.h!, task.m!) : mode === 'words' ? checkNumberWords(answer, task.n!) : checkNumberDigits(answer, task.n!),
    )

  return (
    <form
      className="animate-fade flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (!check) grade()
        else onDone({ task, answer, check })
      }}
    >
      <Card className="mt-4 flex flex-col items-center py-8 text-center">
        {mode === 'time' ? (
          <>
            <Clock h={task.h!} m={task.m!} />
            <p className="mt-3 font-serif text-3xl font-semibold tabular-nums">
              {pad(task.h!)}:{pad(task.m!)}
            </p>
          </>
        ) : mode === 'words' ? (
          <p className="font-serif text-6xl font-semibold tabular-nums">{formatNumber(task.n!)}</p>
        ) : (
          <>
            <p lang="es" className="text-balance font-serif text-3xl font-semibold leading-tight">
              {numberToSpanish(task.n!)}
            </p>
            {canSpeak && <ListenButton text={numberToSpanish(task.n!)} />}
          </>
        )}
      </Card>

      <label htmlFor="num-answer" className="label mt-5">
        {mode === 'digits' ? 'In digits' : 'In Spanish'}
      </label>
      <input
        id="num-answer"
        ref={inputRef}
        className={`input ${check ? (right(check) ? 'border-success' : 'border-danger') : ''}`}
        lang={mode === 'digits' ? undefined : 'es'}
        inputMode={mode === 'digits' ? 'numeric' : 'text'}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        readOnly={!!check}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
      />
      {mode !== 'digits' && !check && <AccentBar target={inputRef} value={answer} onChange={setAnswer} />}

      {check && (
        <Card className="animate-flip mt-5">
          <p className={`text-sm font-bold uppercase tracking-[0.1em] ${right(check) ? 'text-success' : 'text-danger'}`} role="status">
            {right(check) ? '¡Correcto!' : check.verdict === 'almost' ? 'Almost' : 'The answer is'}
          </p>
          <p lang="es" className="mt-1 font-serif text-2xl font-semibold leading-tight">
            {mode === 'digits' ? `${formatNumber(task.n!)} · ${numberToSpanish(task.n!)}` : expectedText(mode, task)}
          </p>
          {check.note && <p className="mt-1 text-sm text-ink-soft">{check.note}</p>}
          {canSpeak && <ListenButton text={spoken(mode, task)} />}
        </Card>
      )}

      <div className="mt-auto pb-4 pt-6">
        <Button type="submit" className="w-full" disabled={!check && !answer.trim()}>
          {check ? 'Next' : 'Check'}
        </Button>
      </div>
    </form>
  )
}

function ListenButton({ text }: { text: string }) {
  return (
    <button type="button" onClick={() => speak(text)} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">
      <Volume2 className="size-5" aria-hidden="true" /> Listen
    </button>
  )
}

/** A simple analogue clock face. */
function Clock({ h, m }: { h: number; m: number }) {
  const hourAngle = ((h % 12) + m / 60) * 30
  const minuteAngle = m * 6
  return (
    <svg viewBox="0 0 120 120" className="size-40" role="img" aria-label={`Clock showing ${pad(h)}:${pad(m)}`}>
      <circle cx="60" cy="60" r="56" className="fill-surface-2 stroke-ink" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="60"
          y1={i % 3 ? 10 : 8}
          x2="60"
          y2={i % 3 ? 15 : 19}
          className="stroke-ink"
          strokeWidth={i % 3 ? 2 : 3.5}
          strokeLinecap="round"
          transform={`rotate(${i * 30} 60 60)`}
        />
      ))}
      <line x1="60" y1="60" x2="60" y2="32" className="stroke-ink" strokeWidth="5" strokeLinecap="round" transform={`rotate(${hourAngle} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="18" className="stroke-primary" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${minuteAngle} 60 60)`} />
      <circle cx="60" cy="60" r="4" className="fill-primary" />
    </svg>
  )
}
