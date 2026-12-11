import type { Card, Entry, ReviewLog } from './db'
import { isKnown, NEW } from './review'

/** Where a word stands: never reviewed, being learned, or remembered for 3+ weeks (on any of its cards). */
export type Status = 'new' | 'learning' | 'known'
export const statusLabels: Record<Status, string> = { new: 'New', learning: 'Learning', known: 'Known' }

export function statusByEntry(cards: Card[]): Map<string, Status> {
  const m = new Map<string, Status>()
  for (const c of cards) {
    if (c.suspended) continue
    if (isKnown(c)) m.set(c.entryId, 'known')
    else if (c.fsrs.state !== NEW && m.get(c.entryId) !== 'known') m.set(c.entryId, 'learning')
  }
  return m
}
export const statusOf = (m: Map<string, Status>, entryId: string): Status => m.get(entryId) ?? 'new'

/** CEFR bands. The course level is set from the owner's notes (and can be changed); these are its steps. */
export const BANDS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type Band = (typeof BANDS)[number]
export type CourseLevel = `${Band}.${1 | 2}`
export const COURSE_LEVELS: CourseLevel[] = BANDS.flatMap((b) => [`${b}.1`, `${b}.2`] as CourseLevel[])
export function courseLevelLabel(l: CourseLevel): string {
  const [band, half] = l.split('.')
  return `${band} · ${half === '1' ? 'first half' : 'second half'}`
}
/** How full each band's bar is for a course level: earlier bands full, the current one a quarter or three quarters. */
export function courseFill(l: CourseLevel): number[] {
  const i = COURSE_LEVELS.indexOf(l)
  return BANDS.map((_, b) => (b < i >> 1 ? 1 : b === i >> 1 ? (i % 2 ? 0.75 : 0.25) : 0))
}

/**
 * Rough vocabulary size usually linked to each band (receptive words, common estimates for Spanish learners).
 * Only a guide: the course level from the notes stays the main estimate.
 */
export const VOCAB_STEPS: { band: Band; from: number }[] = [
  { band: 'A1', from: 0 },
  { band: 'A2', from: 600 },
  { band: 'B1', from: 1200 },
  { band: 'B2', from: 2500 },
  { band: 'C1', from: 4500 },
  { band: 'C2', from: 8000 },
]
export function vocabBand(known: number): { band: Band; next?: Band; toNext: number; pct: number } {
  let i = 0
  while (i + 1 < VOCAB_STEPS.length && known >= VOCAB_STEPS[i + 1].from) i++
  const cur = VOCAB_STEPS[i]
  const nxt = VOCAB_STEPS[i + 1]
  if (!nxt) return { band: cur.band, toNext: 0, pct: 1 }
  return { band: cur.band, next: nxt.band, toNext: nxt.from - known, pct: (known - cur.from) / (nxt.from - cur.from) }
}

/** Share of reviews remembered (Hard/Good/Easy) since a time. First sightings of new cards don't count. */
export function retention(logs: ReviewLog[], since: number): { reviews: number; pct?: number } {
  const counted = logs.filter((l) => l.reviewedAt >= since && l.prevState !== NEW)
  if (!counted.length) return { reviews: 0 }
  return { reviews: counted.length, pct: counted.filter((l) => l.rating > 1).length / counted.length }
}

/** One day's reviews: cards, share remembered, minutes spent. */
export function daySummary(logs: ReviewLog[]): { cards: number; pct?: number; minutes: number } {
  const cards = logs.length
  const right = logs.filter((l) => l.rating > 1).length
  const ms = logs.reduce((s, l) => s + Math.min(l.elapsedMs, 300_000), 0)
  return { cards, pct: cards ? right / cards : undefined, minutes: Math.max(cards ? 1 : 0, Math.round(ms / 60_000)) }
}

export interface Tricky {
  entryId: string
  /** Times "Again" was pressed on this word's cards (after its first sighting). */
  forgot: number
  lapses: number
}
/** Words forgotten most often: lapses plus "Again" presses in the last 60 days. Known words drop off the list. */
export function trickyWords(cards: Card[], logs: ReviewLog[], now: number, limit = 8): Tricky[] {
  const since = now - 60 * 86_400_000
  const status = statusByEntry(cards)
  const m = new Map<string, Tricky>()
  const at = (id: string) => m.get(id) ?? m.set(id, { entryId: id, forgot: 0, lapses: 0 }).get(id)!
  for (const c of cards) if (c.fsrs.lapses) at(c.entryId).lapses += c.fsrs.lapses
  for (const l of logs) {
    if (l.rating !== 1 || l.prevState === NEW || l.reviewedAt < since) continue
    const id = l.entryId ?? l.cardId.split('|')[0]
    at(id).forgot++
  }
  return [...m.values()]
    .filter((t) => status.get(t.entryId) !== 'known' && t.forgot + t.lapses >= 2)
    .sort((a, b) => b.forgot + b.lapses - (a.forgot + a.lapses) || b.forgot - a.forgot)
    .slice(0, limit)
}

export interface Mastery {
  total: number
  new: number
  learning: number
  known: number
}
/** Per lesson: how many of its words are new, being learned, known. */
export function masteryByLesson(entries: Entry[], status: Map<string, Status>): Map<string, Mastery> {
  const m = new Map<string, Mastery>()
  for (const e of entries) {
    if (!e.lessonId || e.archived) continue
    const s = m.get(e.lessonId) ?? m.set(e.lessonId, { total: 0, new: 0, learning: 0, known: 0 }).get(e.lessonId)!
    s.total++
    s[statusOf(status, e.id)]++
  }
  return m
}
