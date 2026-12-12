import { distance } from './answer'
import { checkForm, conjugate, PERSONS } from './conjugate'
import type { Entry } from './db'
import { spanishWithArticle, takesEl } from './entries'
import { CHOICE, TRANSLATE, VERBS, topicLabels, type ChoiceItem, type Topic, type TranslateItem } from './exerciseBank'
import type { StudyLang } from './prefs'
import { fold, forgiveKeyboard } from './text'

export type { Topic } from './exerciseBank'
export { topicLabels } from './exerciseBank'

/** Every question belongs to one of these, for the per-topic summary. */
export type QTopic = Topic | 'verbs' | 'translate' | 'nouns'
export const qTopicLabel = (t: QTopic): string =>
  t === 'verbs' ? 'Verbs in context' : t === 'translate' ? 'Translation' : t === 'nouns' ? 'Your nouns: el / la' : topicLabels[t]

export interface Gloss {
  bg?: string
  en?: string
}

export type Question =
  | { kind: 'choice'; topic: Topic | 'nouns'; text: string; options: string[]; answer: string; why: string; gloss: Gloss }
  | { kind: 'verb'; topic: 'verbs'; text: string; verb: string; person: string; answer: string; rule: string; gloss: Gloss }
  | { kind: 'translate'; topic: 'translate'; prompt: Gloss; answers: string[] }

export type ExerciseKind = 'mixed' | 'choice' | 'verbs' | 'translate' | 'nouns' | 'match'

export type Verdict = 'correct' | 'accent' | 'almost' | 'wrong'
export interface Checked {
  verdict: Verdict
  note?: string
}
/** Right answers: correct, or correct apart from an accent. */
export const isRight = (v: Verdict) => v === 'correct' || v === 'accent'

type Rand = () => number

export function shuffle<T>(items: readonly T[], rand: Rand = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const sample = <T>(items: readonly T[], n: number, rand: Rand) => shuffle(items, rand).slice(0, n)

/** The sentence with the gap filled in ("—" means nothing goes there). */
export function fillGap(text: string, answer: string): string {
  if (answer !== '—') return text.replace('___', answer)
  const out = text.replace(/___\s*/, '')
  return text.startsWith('___') ? out.charAt(0).toUpperCase() + out.slice(1) : out
}

const fromChoice = (i: ChoiceItem, rand: Rand): Question => ({
  kind: 'choice',
  topic: i.topic,
  text: i.text,
  options: shuffle(i.options, rand),
  answer: i.answer,
  why: i.why,
  gloss: { bg: i.bg, en: i.en },
})

function fromVerb(i: (typeof VERBS)[number]): Question {
  const conj = conjugate(i.verb)!
  return {
    kind: 'verb',
    topic: 'verbs',
    text: i.text,
    verb: i.verb,
    person: PERSONS[i.person],
    answer: conj.forms[i.person],
    rule: conj.rule,
    gloss: { bg: i.bg, en: i.en },
  }
}

const fromTranslate = (i: TranslateItem): Question => ({ kind: 'translate', topic: 'translate', prompt: { bg: i.bg, en: i.en }, answers: i.es })

/** The learner's nouns that make a clean el / la question (gender known, not a médico / médica pair). */
export function nounPool(entries: Entry[]): Entry[] {
  return entries.filter(
    (e) =>
      e.type === 'noun' &&
      !e.archived &&
      !e.feminine &&
      !/\s/.test(e.spanish.trim()) &&
      (e.article === 'los' || e.article === 'las' || (!e.article && (e.gender === 'm' || e.gender === 'f'))),
  )
}

export function nounQuestion(e: Entry, rand: Rand = Math.random): Question {
  const gloss = { bg: e.bg, en: e.en }
  if (e.article === 'los' || e.article === 'las') {
    return {
      kind: 'choice',
      topic: 'nouns',
      text: `___ ${e.spanish}`,
      options: ['los', 'las'],
      answer: e.article,
      why: `${e.spanish}: ${e.article === 'los' ? 'masculine' : 'feminine'} plural.`,
      gloss,
    }
  }
  const fem = e.gender === 'f'
  const el = fem && takesEl(e.spanish)
  const definite = rand() < 0.6
  const [m, f] = definite ? ['el', 'la'] : ['un', 'una']
  const w = e.spanish
  const why = el
    ? `${w} is feminine, but takes ${m} before its stressed a-.`
    : `${w} is ${fem ? 'feminine' : 'masculine'}${!fem && /a$/i.test(w) ? ', even with -a' : fem && /o$/i.test(w) ? ', even with -o' : ''}.`
  return { kind: 'choice', topic: 'nouns', text: `___ ${w}`, options: [m, f], answer: fem && !el ? f : m, why, gloss }
}

export interface BuildOptions {
  topics?: Topic[]
  entries?: Entry[]
  rand?: Rand
}

/** A round of questions. Mixed = a self-check across everything, one question per grammar topic. */
export function buildQuestions(kind: Exclude<ExerciseKind, 'match'>, o: BuildOptions = {}): Question[] {
  const rand = o.rand ?? Math.random
  const nouns = nounPool(o.entries ?? [])
  switch (kind) {
    case 'choice': {
      const pool = CHOICE.filter((i) => !o.topics?.length || o.topics.includes(i.topic))
      return sample(pool, 10, rand).map((i) => fromChoice(i, rand))
    }
    case 'verbs':
      return sample(VERBS, 10, rand).map(fromVerb)
    case 'translate':
      return sample(TRANSLATE, 8, rand).map(fromTranslate)
    case 'nouns':
      return sample(nouns, 10, rand).map((e) => nounQuestion(e, rand))
    case 'mixed': {
      const topics = shuffle([...new Set(CHOICE.map((i) => i.topic))], rand)
      const choice = topics.slice(0, nouns.length ? 6 : 7).map((t) => fromChoice(sample(CHOICE.filter((i) => i.topic === t), 1, rand)[0], rand))
      const qs = [
        ...choice,
        ...sample(VERBS, 3, rand).map(fromVerb),
        ...sample(TRANSLATE, 2, rand).map(fromTranslate),
        ...sample(nouns, 1, rand).map((e) => nounQuestion(e, rand)),
      ]
      return shuffle(qs, rand)
    }
  }
}

const SUBJECT = /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/

/** A verb typed into a gap: accents forgiven but flagged; a missing "me / te / se…" is "almost". */
export function checkVerb(input: string, answer: string): Checked {
  return forgiveKeyboard(input, (s) => verbLatin(s, answer))
}

function verbLatin(input: string, answer: string): Checked {
  const typed = input.trim().toLowerCase().replace(SUBJECT, '')
  const r = checkForm(typed, answer)
  if (r === 'correct') return { verdict: 'correct' }
  if (r === 'accent') return { verdict: 'accent', note: `Mind the accent: ${answer}` }
  if (r === 'pronoun') return { verdict: 'almost', note: `Don't forget the pronoun: ${answer}` }
  return { verdict: 'wrong' }
}

const plain = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[¿¡?!.,;:"“”«»…—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * A whole sentence: punctuation and capitals never matter, a subject pronoun at the start is optional,
 * accents are forgiven but flagged, and a small typo is "almost". `best` is the closest accepted answer.
 */
export function checkSentence(input: string, answers: string[]): Checked & { best: string } {
  return forgiveKeyboard(input, (s) => sentenceLatin(s, answers))
}

function sentenceLatin(input: string, answers: string[]): Checked & { best: string } {
  const typed = plain(input)
  if (!typed) return { verdict: 'wrong', best: answers[0] }
  const tries = [typed, typed.replace(SUBJECT, '')]
  const accepted = answers.map((a) => ({ a, p: plain(a) }))
  for (const { a, p } of accepted) if (tries.includes(p)) return { verdict: 'correct', best: a }
  for (const { a, p } of accepted) if (tries.some((t) => fold(t) === fold(p))) return { verdict: 'accent', note: 'Mind the accents.', best: a }
  let best = accepted[0]
  let bestD = Infinity
  for (const x of accepted) {
    const d = Math.min(...tries.map((t) => distance(fold(t), fold(x.p))))
    if (d < bestD) [best, bestD] = [x, d]
  }
  const allowed = Math.min(3, Math.floor(best.p.length / 8))
  if (bestD <= allowed) return { verdict: 'almost', note: 'Almost: check the spelling.', best: best.a }
  return { verdict: 'wrong', best: best.a }
}

/** Score per topic, in the order topics first appear. */
export function topicScores(results: { q: Question; right: boolean }[]): { topic: QTopic; right: number; total: number }[] {
  const m = new Map<QTopic, { topic: QTopic; right: number; total: number }>()
  for (const { q, right } of results) {
    const s = m.get(q.topic) ?? m.set(q.topic, { topic: q.topic, right: 0, total: 0 }).get(q.topic)!
    s.total++
    if (right) s.right++
  }
  return [...m.values()]
}

export interface Pair {
  id: string
  es: string
  tr: string
}

/** Pairs for "Match the pairs": no two cards on one side may look the same. */
export function matchPairs(entries: Entry[], lang: StudyLang, n: number, rand: Rand = Math.random): Pair[] {
  const out: Pair[] = []
  const seenEs = new Set<string>()
  const seenTr = new Set<string>()
  for (const e of shuffle(entries, rand)) {
    if (out.length >= n) break
    if (e.archived) continue
    const tr = (lang === 'bg' ? e.bg : e.en) ?? (lang === 'bg' ? e.en : e.bg)
    if (!tr?.trim()) continue
    const es = spanishWithArticle(e)
    const kEs = fold(es)
    const kTr = fold(tr)
    if (seenEs.has(kEs) || seenTr.has(kTr)) continue
    seenEs.add(kEs)
    seenTr.add(kTr)
    out.push({ id: e.id, es, tr: tr.trim() })
  }
  return out
}
