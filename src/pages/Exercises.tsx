import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Volume2, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AccentBar } from '../components/AccentBar'
import { Art } from '../components/Art'
import { PracticeFrame } from '../components/PracticeFrame'
import { Button, Card } from '../components/ui'
import { db } from '../lib/db'
import {
  buildQuestions,
  checkSentence,
  checkVerb,
  fillGap,
  isRight,
  matchPairs,
  nounPool,
  qTopicLabel,
  shuffle,
  topicLabels,
  topicScores,
  type Checked,
  type ExerciseKind,
  type Gloss,
  type Pair,
  type Question,
  type Topic,
} from '../lib/exercises'
import { logPractice } from '../lib/practiceLog'
import { usePrefs, type StudyLang } from '../lib/prefs'
import { canSpeak, speak } from '../lib/speech'

const TOPICS = Object.keys(topicLabels) as Topic[]
const KINDS: ExerciseKind[] = ['mixed', 'choice', 'verbs', 'translate', 'nouns', 'match']
const MATCH_ROUNDS = 3
const MATCH_SIZE = 5

interface Result {
  q: Question
  answer: string
  check: Checked
  right: boolean
}

const gloss = (g: Gloss, lang: StudyLang) => (lang === 'bg' ? (g.bg ?? g.en) : (g.en ?? g.bg))

/** Homework-style exercises: choose, fill in the verb, translate, el / la, match the pairs. All checked for you. */
export function Exercises() {
  const navigate = useNavigate()
  const { studyLang } = usePrefs()
  const [params] = useSearchParams()
  const entries = useLiveQuery(() => db.entries.toArray(), [])
  const [kind, setKind] = useState<ExerciseKind>(() => {
    const k = params.get('kind') as ExerciseKind
    return KINDS.includes(k) ? k : 'mixed'
  })
  const [topics, setTopics] = useState<Topic[]>(() => (params.get('topics') ?? '').split(',').filter((t): t is Topic => TOPICS.includes(t as Topic)))
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [results, setResults] = useState<Result[]>([])
  const [match, setMatch] = useState<Pair[][] | null>(null)

  const nounCount = useMemo(() => nounPool(entries ?? []).length, [entries])
  const pairCount = useMemo(() => matchPairs(entries ?? [], studyLang, 1000).length, [entries, studyLang])
  const available = (k: ExerciseKind) => (k === 'nouns' ? nounCount >= 4 : k === 'match' ? pairCount >= MATCH_SIZE : true)

  const start = () => {
    if (kind === 'match') {
      // Whole rounds of five only (at least five pairs are needed to start).
      const pairs = matchPairs(entries ?? [], studyLang, MATCH_ROUNDS * MATCH_SIZE)
      const rounds = Array.from({ length: Math.floor(pairs.length / MATCH_SIZE) }, (_, r) => pairs.slice(r * MATCH_SIZE, (r + 1) * MATCH_SIZE))
      setMatch(rounds)
      return
    }
    setResults([])
    setQuestions(buildQuestions(kind, { topics, entries: entries ?? [] }))
  }
  const backToSetup = () => {
    setQuestions(null)
    setMatch(null)
  }

  if (match) return <MatchGame rounds={match} onAgain={start} onClose={backToSetup} />

  if (questions) {
    const i = results.length
    if (i >= questions.length) return <Summary results={results} kind={kind} onAgain={start} onClose={backToSetup} />
    return (
      <PracticeFrame progress={i / questions.length} count={`${i + 1} / ${questions.length}`} onClose={backToSetup}>
        <QuestionView
          key={i}
          q={questions[i]}
          lang={studyLang}
          onDone={(r) => {
            setResults((rs) => [...rs, r])
            void logPractice(`ex:${r.q.topic}`, r.right)
          }}
        />
      </PracticeFrame>
    )
  }

  const options: Record<ExerciseKind, [string, string]> = {
    mixed: ['Self-check', '12 questions across all your grammar topics. A quick check-up.'],
    choice: ['Choose the right word', 'ser o estar, hay, al / del, muy / mucho…'],
    verbs: ['Verbs in context', 'Nosotros ___ (vivir) en Madrid.'],
    translate: ['Translate into Spanish', studyLang === 'bg' ? 'Аз съм от България. → Soy de Bulgaria.' : "I'm from Bulgaria. → Soy de Bulgaria."],
    nouns: ['el or la? Your nouns', nounCount >= 4 ? `${nounCount} nouns from your notebook.` : 'Add a few nouns with el / la first.'],
    match: ['Match the pairs', pairCount >= MATCH_SIZE ? 'Your words, five at a time.' : 'Add at least five words with a translation first.'],
  }
  const count = kind === 'mixed' ? 12 : kind === 'translate' ? 8 : kind === 'nouns' ? Math.min(10, nounCount) : 10

  return (
    <PracticeFrame onClose={() => navigate('/review')}>
      <div className="animate-fade pb-8">
        <div className="flex items-center gap-4">
          <Art name="onboardingCapture" className="w-24 shrink-0" />
          <div>
            <h1 className="font-serif text-[28px] font-semibold leading-tight">Exercises</h1>
            <p className="mt-1 text-[15px] text-ink-soft">Like your homework, checked for you.</p>
          </div>
        </div>

        <h2 className="label mt-8">What to practise</h2>
        <div className="grid gap-2" role="radiogroup" aria-label="What to practise">
          {KINDS.map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={kind === k}
              disabled={!available(k)}
              onClick={() => setKind(k)}
              className={`rounded-2xl border p-4 text-left transition disabled:opacity-55 ${kind === k ? 'border-primary bg-primary-soft' : 'border-line bg-surface'}`}
            >
              <span className="block font-semibold">{options[k][0]}</span>
              <span className="block text-sm text-ink-soft" lang={k === 'verbs' ? 'es' : undefined}>
                {options[k][1]}
              </span>
            </button>
          ))}
        </div>

        {kind === 'choice' && (
          <>
            <h2 className="label mt-6">Topics</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Topics">
              <Chip pressed={topics.length === 0} onClick={() => setTopics([])}>
                All topics
              </Chip>
              {TOPICS.map((t) => (
                <Chip
                  key={t}
                  pressed={topics.includes(t)}
                  onClick={() => setTopics(topics.includes(t) ? topics.filter((x) => x !== t) : [...topics, t])}
                >
                  <span lang="es">{topicLabels[t]}</span>
                </Chip>
              ))}
            </div>
          </>
        )}

        <Button className="mt-8 w-full" onClick={start} disabled={!available(kind)}>
          {kind === 'match' ? `Start · ${Math.min(MATCH_ROUNDS, Math.floor(pairCount / MATCH_SIZE))} rounds` : `Start · ${count} questions`}
        </Button>
      </div>
    </PracticeFrame>
  )
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition ${
        pressed ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-soft'
      }`}
    >
      {children}
    </button>
  )
}

/** The sentence with its gap: an empty slot, or the answer once checked. */
function Gapped({ text, fill }: { text: string; fill?: string }) {
  const [before, after] = text.split('___')
  const shown = fill === '—' ? '—' : fill
  return (
    <p lang="es" className="text-balance font-serif text-[26px] font-semibold leading-snug">
      {before}
      <span
        className={`mx-0.5 inline-block min-w-16 rounded-lg border-b-2 px-1.5 text-center ${
          fill === undefined ? 'border-ink-soft/60 text-transparent' : 'border-success bg-success-soft text-success'
        }`}
      >
        {fill === undefined ? '…' : shown}
        {fill === undefined && <span className="sr-only">gap</span>}
      </span>
      {after}
    </p>
  )
}

function QuestionView({ q, lang, onDone }: { q: Question; lang: StudyLang; onDone: (r: Result) => void }) {
  const [answer, setAnswer] = useState('')
  const [check, setCheck] = useState<(Checked & { best?: string }) | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const finish = () => check && onDone({ q, answer, check, right: isRight(check.verdict) })
  const choose = (o: string) => {
    if (check) return
    setAnswer(o)
    setCheck({ verdict: o === (q as { answer: string }).answer ? 'correct' : 'wrong' })
  }
  const grade = () => {
    if (q.kind === 'verb') setCheck(checkVerb(answer, q.answer))
    if (q.kind === 'translate') setCheck(checkSentence(answer, q.answers))
  }

  const right = check ? isRight(check.verdict) : false
  const solution = q.kind === 'translate' ? (check?.best ?? q.answers[0]) : fillGap(q.text, q.answer)
  const meaning = q.kind === 'translate' ? undefined : gloss(q.gloss, lang)

  return (
    <form
      className="animate-fade flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (!check) grade()
        else finish()
      }}
    >
      <p className="mt-2 text-sm font-semibold text-ink-soft">
        {q.kind === 'choice' ? (q.topic === 'nouns' ? 'el or la?' : 'Choose the right word') : q.kind === 'verb' ? 'Write the verb' : 'Say it in Spanish'}
        {q.kind === 'choice' && q.topic !== 'nouns' && <span lang="es"> · {qTopicLabel(q.topic)}</span>}
      </p>

      <Card className="mt-3 py-7 text-center">
        {q.kind === 'translate' ? (
          <p lang={q.prompt[lang] ? lang : lang === 'bg' ? 'en' : 'bg'} className="text-balance font-serif text-[26px] font-semibold leading-snug">
            {gloss(q.prompt, lang)}
          </p>
        ) : (
          <>
            <Gapped text={q.text} fill={check ? q.answer : undefined} />
            {q.kind === 'verb' && (
              <p className="mt-3 text-[15px] text-ink-soft">
                <span lang="es" className="font-semibold text-ink">
                  {q.verb}
                </span>{' '}
                · <span lang="es">{q.person}</span>
              </p>
            )}
            {q.kind === 'choice' && q.topic === 'nouns' && meaning && <p className="mt-3 text-[15px] text-ink-soft">{meaning}</p>}
          </>
        )}
      </Card>

      {q.kind === 'choice' ? (
        <div className={`mt-5 grid gap-2 ${q.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`} role="group" aria-label="Options">
          {q.options.map((o) => {
            const isAnswer = o === q.answer
            const picked = o === answer
            const style = !check
              ? 'border-line bg-surface hover:bg-surface-2'
              : isAnswer
                ? 'border-success bg-success-soft text-success'
                : picked
                  ? 'border-danger bg-primary-soft text-danger'
                  : 'border-line bg-surface opacity-50'
            return (
              <button
                key={o}
                type="button"
                lang="es"
                onClick={() => choose(o)}
                disabled={!!check}
                aria-label={o === '—' ? 'nothing (no word)' : undefined}
                className={`flex min-h-14 items-center justify-center gap-1.5 rounded-2xl border px-3 text-lg font-semibold transition disabled:cursor-default ${style}`}
              >
                {check && isAnswer && <Check className="size-5" aria-hidden="true" />}
                {check && picked && !isAnswer && <X className="size-5" aria-hidden="true" />}
                {o}
              </button>
            )
          })}
        </div>
      ) : (
        <>
          <label htmlFor="ex-answer" className="label mt-5">
            {q.kind === 'verb' ? 'The verb' : 'In Spanish'}
          </label>
          <input
            id="ex-answer"
            ref={inputRef}
            className={`input text-[17px] ${check ? (right ? 'border-success' : 'border-danger') : ''}`}
            lang="es"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            readOnly={!!check}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize={q.kind === 'translate' ? 'sentences' : 'off'}
            spellCheck={false}
            enterKeyHint="done"
          />
          {!check && <AccentBar target={inputRef} value={answer} onChange={setAnswer} />}
        </>
      )}

      {check && (
        <Card className="animate-flip mt-5">
          <p className={`text-sm font-bold uppercase tracking-[0.1em] ${right ? 'text-success' : 'text-danger'}`} role="status">
            {check.verdict === 'correct' ? '¡Correcto!' : check.verdict === 'accent' ? 'Right · mind the accent' : check.verdict === 'almost' ? 'Almost' : 'Not quite'}
          </p>
          <p lang="es" className="mt-1 font-serif text-xl font-semibold leading-snug">
            {solution}
          </p>
          {check.note && <p className="mt-1 text-sm text-ink-soft">{check.note}</p>}
          {q.kind === 'choice' && <p className="mt-2 text-[15px] leading-relaxed">{q.why}</p>}
          {q.kind === 'verb' && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{q.rule}</p>}
          {q.kind === 'translate' && q.answers.length > 1 && (
            <p className="mt-2 text-sm text-ink-soft">
              Also right: <span lang="es">{q.answers.filter((a) => a !== solution).slice(0, 2).join(' · ')}</span>
            </p>
          )}
          {meaning && q.topic !== 'nouns' && (
            <p className="mt-2 text-sm text-ink-soft" lang={lang}>
              {meaning}
            </p>
          )}
          {canSpeak && (
            <button type="button" onClick={() => speak(solution)} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">
              <Volume2 className="size-5" aria-hidden="true" /> Listen
            </button>
          )}
        </Card>
      )}

      <div className="mt-auto pb-4 pt-6">
        {q.kind === 'choice' ? (
          check && (
            <Button type="submit" className="w-full">
              Next
            </Button>
          )
        ) : (
          <div className="grid grid-cols-[auto_1fr] gap-2">
            {!check && (
              <Button type="button" variant="secondary" onClick={() => setCheck({ verdict: 'wrong', best: q.kind === 'translate' ? q.answers[0] : undefined })}>
                I don't know
              </Button>
            )}
            <Button type="submit" className={check ? 'col-span-2' : ''} disabled={!check && !answer.trim()}>
              {check ? 'Next' : 'Check'}
            </Button>
          </div>
        )}
      </div>
    </form>
  )
}

function Summary({ results, kind, onAgain, onClose }: { results: Result[]; kind: ExerciseKind; onAgain: () => void; onClose: () => void }) {
  const score = results.filter((r) => r.right).length
  const total = results.length
  const misses = results.filter((r) => !r.right)
  const topics = topicScores(results)
  return (
    <PracticeFrame onClose={onClose}>
      <div className="animate-fade flex flex-1 flex-col items-center pt-4 text-center">
        <Art name="emptyReviewDone" className="w-36" />
        <h1 className="mt-3 font-serif text-[32px] font-semibold">
          {score === total ? '¡Perfecto!' : score >= total * 0.7 ? '¡Muy bien!' : '¡Ánimo! Practice makes perfect'}
        </h1>
        <p className="mt-1 text-[17px] text-ink-soft">
          {score} of {total} right
        </p>

        {kind === 'mixed' && (
          <Card className="mt-6 w-full text-left">
            <h2 className="label">By topic</h2>
            <ul className="divide-y divide-line">
              {topics.map((t) => (
                <li key={t.topic} className="flex items-center justify-between gap-3 py-2">
                  <span lang="es">{qTopicLabel(t.topic)}</span>
                  <span className={`text-sm font-semibold ${t.right === t.total ? 'text-success' : 'text-danger'}`}>
                    {t.right} / {t.total}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {misses.length > 0 && (
          <Card className="mt-4 w-full text-left">
            <h2 className="label">To look at again</h2>
            <ul className="divide-y divide-line">
              {misses.map(({ q, answer, check }, k) => (
                <li key={k} className="py-2.5">
                  <p lang="es" className="font-semibold">
                    {q.kind === 'translate' ? (check as { best?: string }).best ?? q.answers[0] : fillGap(q.text, q.answer)}
                  </p>
                  {answer.trim() && (
                    <p className="text-sm text-ink-soft">
                      You wrote: <span lang="es">{answer}</span>
                    </p>
                  )}
                  {q.kind === 'choice' && <p className="text-sm text-ink-soft">{q.why}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="mt-auto flex w-full flex-col gap-2 pb-6 pt-8">
          <Button onClick={onAgain}>Practice again</Button>
          <Button variant="secondary" onClick={onClose}>
            Change
          </Button>
        </div>
      </div>
    </PracticeFrame>
  )
}

/** Tap a Spanish card, then its translation. Five pairs a round. */
function MatchGame({ rounds, onAgain, onClose }: { rounds: Pair[][]; onAgain: () => void; onClose: () => void }) {
  const [round, setRound] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  if (round >= rounds.length) {
    const pairs = rounds.flat().length
    return (
      <PracticeFrame onClose={onClose}>
        <div className="animate-fade flex flex-1 flex-col items-center pt-4 text-center">
          <Art name="emptyReviewDone" className="w-36" />
          <h1 className="mt-3 font-serif text-[32px] font-semibold">{mistakes === 0 ? '¡Perfecto!' : mistakes <= 3 ? '¡Muy bien!' : '¡Bien hecho!'}</h1>
          <p className="mt-1 text-[17px] text-ink-soft">
            {pairs} pairs matched · {mistakes === 0 ? 'no mistakes' : `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`}
          </p>
          <div className="mt-auto flex w-full flex-col gap-2 pb-6 pt-8">
            <Button onClick={onAgain}>Play again</Button>
            <Button variant="secondary" onClick={onClose}>
              Change
            </Button>
          </div>
        </div>
      </PracticeFrame>
    )
  }
  return (
    <PracticeFrame progress={round / rounds.length} count={`${round + 1} / ${rounds.length}`} onClose={onClose}>
      <MatchRound key={round} pairs={rounds[round]} onMistake={() => setMistakes((m) => m + 1)} onDone={() => setRound((r) => r + 1)} />
    </PracticeFrame>
  )
}

function MatchRound({ pairs, onMistake, onDone }: { pairs: Pair[]; onMistake: () => void; onDone: () => void }) {
  const [left] = useState(() => shuffle(pairs))
  const [right] = useState(() => shuffle(pairs))
  const [picked, setPicked] = useState<{ side: 'es' | 'tr'; id: string } | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<{ es: string; tr: string } | null>(null)
  const [said, setSaid] = useState('')
  const finished = done.size === pairs.length

  const tap = (side: 'es' | 'tr', id: string) => {
    if (done.has(id) || finished) return
    setWrong(null)
    if (!picked || picked.side === side) return setPicked({ side, id })
    const es = side === 'es' ? id : picked.id
    const tr = side === 'tr' ? id : picked.id
    setPicked(null)
    if (es === tr) {
      const pair = pairs.find((p) => p.id === es)!
      setDone(new Set(done).add(es))
      setSaid(`Match: ${pair.es}, ${pair.tr}`)
      if (canSpeak) speak(pair.es)
    } else {
      setWrong({ es, tr })
      setSaid('Not a pair. Try again.')
      onMistake()
    }
  }

  const card = (side: 'es' | 'tr', p: Pair) => {
    const isDone = done.has(p.id)
    const isPicked = picked?.side === side && picked.id === p.id
    const isWrong = wrong?.[side] === p.id
    return (
      <button
        key={p.id}
        type="button"
        lang={side === 'es' ? 'es' : undefined}
        onClick={() => tap(side, p.id)}
        disabled={isDone}
        aria-pressed={isPicked}
        className={`flex min-h-16 items-center justify-center rounded-2xl border px-3 py-2 text-center text-[15px] font-semibold leading-snug transition ${
          isDone
            ? 'border-success bg-success-soft text-success opacity-70'
            : isWrong
              ? 'border-danger bg-primary-soft text-danger'
              : isPicked
                ? 'border-primary bg-primary-soft ring-2 ring-primary'
                : 'border-line bg-surface hover:bg-surface-2'
        }`}
      >
        {p[side]}
      </button>
    )
  }

  return (
    <div className="animate-fade flex flex-1 flex-col">
      <p className="mt-2 text-sm font-semibold text-ink-soft">Tap a word, then its translation.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="grid gap-2" role="group" aria-label="Spanish">
          {left.map((p) => card('es', p))}
        </div>
        <div className="grid gap-2" role="group" aria-label="Translations">
          {right.map((p) => card('tr', p))}
        </div>
      </div>
      <p className="sr-only" role="status">
        {said}
      </p>
      <div className="mt-auto pb-4 pt-6">
        {finished && (
          <Button className="w-full" onClick={onDone} autoFocus>
            Next
          </Button>
        )}
      </div>
    </div>
  )
}
