import type { DefaultScheduler } from 'ts-fsrs'
import { db, rememberDeleted, type Card, type Entry, type FsrsCard, type Lang, type ReviewLog } from './db'

export type Direction = Card['direction']
export type { DirectionPref } from './prefs'
import type { DirectionPref } from './prefs'
export type ReviewMode = ReviewLog['mode']
type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>
export type { FsrsCard }

/** FSRS grades. Same numbers as ts-fsrs's Rating (kept here so the library can load lazily). */
export const Grade = { Again: 1, Hard: 2, Good: 3, Easy: 4 } as const
export type GradeValue = (typeof Grade)[keyof typeof Grade]
export const gradeLabels: Record<GradeValue, string> = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' }

/** FSRS card states: 0 new, 1 learning, 2 review, 3 relearning. */
export const NEW = 0

/** A card that comes back within this window is shown again in the same session. */
const REQUEUE_MS = 20 * 60_000

let scheduler: Promise<Scheduler> | undefined
/** The FSRS scheduler (loaded on first use). Target retention 90%, light fuzz to spread reviews. */
export function getScheduler(): Promise<Scheduler> {
  scheduler ??= import('ts-fsrs').then(({ DefaultScheduler }) =>
    DefaultScheduler({ version: 'FSRS-7', desiredRetention: 0.9, enableFuzz: true, maximumInterval: 3650 }),
  )
  return scheduler
}

export const cardId = (entryId: string, lang: Lang, direction: Direction) => `${entryId}|${lang}|${direction}`

const directionsOf = (pref: DirectionPref): Direction[] => (pref === 'mixed' ? ['from-es', 'to-es'] : [pref])

const startOfDay = (now: number) => {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Makes sure every word has its flashcards: one per translation language × direction. Never touches existing cards. */
export async function ensureCards(now = Date.now()): Promise<number> {
  const s = await getScheduler()
  return db.transaction('rw', db.entries, db.cards, async () => {
    const have = new Set(await db.cards.toCollection().primaryKeys())
    const add: Card[] = []
    await db.entries.each((e) => {
      if (e.archived) return
      for (const lang of ['bg', 'en'] as const) {
        if (!e[lang]?.trim()) continue
        for (const direction of ['from-es', 'to-es'] as const) {
          const id = cardId(e.id, lang, direction)
          if (have.has(id)) continue
          const fsrs = s.newCard({ now: new Date(now) }) as FsrsCard
          add.push({ id, entryId: e.id, lang, direction, fsrs, due: now, suspended: false })
        }
      }
    })
    if (add.length) await db.cards.bulkAdd(add)
    return add.length
  })
}

export interface QueueOptions {
  lang: Lang
  direction: DirectionPref
  newPerDay: number
  size: number
  now?: number
}

export interface SessionItem {
  card: Card
  entry: Entry
}

interface Plan {
  due: SessionItem[]
  fresh: SessionItem[]
  /** New cards still allowed today. */
  newLeft: number
  /** Earliest upcoming due time (for "next review" messages). */
  nextDue?: number
}

async function plan({ lang, direction, newPerDay, now = Date.now() }: QueueOptions): Promise<Plan> {
  const dirs = directionsOf(direction)
  const [cards, entries, todayLogs] = await Promise.all([
    db.cards.toArray(),
    db.entries.toArray(),
    db.reviewLogs.where('reviewedAt').aboveOrEqual(startOfDay(now)).toArray(),
  ])
  const byId = new Map(entries.map((e) => [e.id, e]))
  const byCardId = new Map(cards.map((c) => [c.id, c]))
  const newToday = todayLogs.filter((l) => l.prevState === NEW).length

  const due: SessionItem[] = []
  const fresh: SessionItem[] = []
  let nextDue: number | undefined
  for (const card of cards) {
    const entry = byId.get(card.entryId)
    // Skip cards whose word was deleted/archived or lost this translation.
    if (!entry || entry.archived || !entry[card.lang]?.trim() || card.suspended) continue
    if (card.lang !== lang || !dirs.includes(card.direction)) continue
    if (card.fsrs.state !== NEW) {
      if (card.due <= now) due.push({ card, entry })
      else if (nextDue === undefined || card.due < nextDue) nextDue = card.due
      continue
    }
    // A new "produce the Spanish" card waits until its "recognise" sibling has been seen at least once (mixed mode).
    if (direction === 'mixed' && card.direction === 'to-es') {
      const sibling = byCardId.get(cardId(entry.id, lang, 'from-es'))
      if (sibling && (sibling.fsrs.state === NEW || (sibling.fsrs.lastReviewAt?.getTime() ?? 0) >= startOfDay(now))) continue
    }
    fresh.push({ card, entry })
  }
  due.sort((a, b) => a.card.due - b.card.due)
  // New words: the ones you added yourself (typed, pasted, scanned: what you're studying now) come before imported
  // ones (the starter pack), so they don't wait behind hundreds of older words. Oldest first within each group.
  const imported = (e: Entry) => (e.source === 'import' ? 1 : 0)
  fresh.sort(
    (a, b) =>
      imported(a.entry) - imported(b.entry) || a.entry.createdAt - b.entry.createdAt || (a.card.direction === 'from-es' ? -1 : 1),
  )
  return { due, fresh, newLeft: Math.max(0, newPerDay - newToday), nextDue }
}

/** Numbers for the Review screen: cards due now and new cards available today. */
export async function queueStats(o: QueueOptions): Promise<{ due: number; fresh: number; nextIn?: number }> {
  const now = o.now ?? Date.now()
  const p = await plan({ ...o, now })
  return { due: p.due.length, fresh: Math.min(p.newLeft, p.fresh.length), nextIn: p.nextDue && p.nextDue - now }
}

/** Builds a session: due cards first (oldest first), then new words, at most one card per word. */
export async function buildSession(o: QueueOptions): Promise<SessionItem[]> {
  const p = await plan(o)
  const out: SessionItem[] = []
  const words = new Set<string>()
  const take = (item: SessionItem) => {
    if (out.length >= o.size || words.has(item.entry.id)) return false
    words.add(item.entry.id)
    out.push(item)
    return true
  }
  for (const item of p.due) take(item)
  let newLeft = p.newLeft
  for (const item of p.fresh) {
    if (newLeft <= 0 || out.length >= o.size) break
    if (take(item)) newLeft--
  }
  return out
}

/**
 * "Before class": the words of one lesson, whatever their schedule (due or not, new or not), one card per word,
 * the ones you don't know yet first. Ratings count like any review; FSRS takes the early timing into account.
 */
export async function buildLessonSession(lessonId: string, o: QueueOptions): Promise<SessionItem[]> {
  const dirs = directionsOf(o.direction)
  const entries = (await db.entries.where('lessonId').equals(lessonId).toArray()).filter((e) => !e.archived && e[o.lang]?.trim())
  const cards = await db.cards.where('entryId').anyOf(entries.map((e) => e.id)).toArray()
  const items: SessionItem[] = []
  for (const entry of entries) {
    const options = cards.filter((c) => c.entryId === entry.id && c.lang === o.lang && dirs.includes(c.direction) && !c.suspended)
    // A word never seen starts with "recognise the Spanish"; otherwise the card that's most due.
    const pick = options.every((c) => c.fsrs.state === NEW)
      ? (options.find((c) => c.direction === 'from-es') ?? options[0])
      : options.filter((c) => c.fsrs.state !== NEW).sort((a, b) => a.due - b.due)[0]
    if (pick) items.push({ entry, card: pick })
  }
  items.sort((a, b) => Number(isKnown(a.card)) - Number(isKnown(b.card)) || a.card.due - b.card.due)
  return items.slice(0, o.size)
}

/** The latest lesson with words to recap in this language, for the "Before class" card. */
export async function lessonToRecap(lang: Lang): Promise<{ id: string; title: string; words: number } | null> {
  for (const lesson of await db.lessons.orderBy('date').reverse().toArray()) {
    const words = await db.entries
      .where('lessonId')
      .equals(lesson.id)
      .filter((e) => !e.archived && !!e[lang]?.trim())
      .count()
    if (words) return { id: lesson.id, title: lesson.title, words }
  }
  return null
}

export interface Rated {
  card: Card
  /** For undo. */
  before: Card
  logId: string
  /** True when the card is due again within this session (e.g. "Again" → in a minute). */
  again: boolean
}

/** Saves a rating: the card's next date comes from FSRS; a review log is written for the calendar and stats. */
export async function rateCard(card: Card, grade: GradeValue, mode: ReviewMode, elapsedMs: number, now = Date.now()): Promise<Rated> {
  const s = await getScheduler()
  const result = s.review({ card: card.fsrs as never, grade, now: new Date(now) })
  const fsrs = result.card as FsrsCard
  const updated: Card = { ...card, fsrs, due: fsrs.dueAt.getTime(), updatedAt: now }
  const logId = crypto.randomUUID()
  await db.transaction('rw', db.cards, db.reviewLogs, async () => {
    await db.cards.put(updated)
    await db.reviewLogs.add({
      id: logId,
      cardId: card.id,
      entryId: card.entryId,
      rating: grade,
      prevState: card.fsrs.state,
      reviewedAt: now,
      elapsedMs: Math.min(elapsedMs, 5 * 60_000),
      mode,
    })
  })
  return { card: updated, before: card, logId, again: updated.due - now < REQUEUE_MS }
}

/** Undo a rating: the card goes back exactly as it was and the log entry is removed. */
export async function undoRating(r: Pick<Rated, 'before' | 'logId'>): Promise<void> {
  await db.transaction('rw', [db.cards, db.reviewLogs, db.deletions], async () => {
    await db.cards.put(r.before)
    await db.reviewLogs.delete(r.logId)
    await rememberDeleted('reviewLogs', [r.logId])
  })
}

/** "1m", "10m", "3h", "4d", "2mo", "1y": how long until a card comes back. */
export function formatInterval(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000))
  if (min < 60) return `${min}m`
  const h = Math.round(min / 60)
  if (h < 24) return `${h}h`
  const d = Math.round(h / 24)
  if (d < 30) return `${d}d`
  const mo = Math.round(d / 30)
  if (mo < 12) return `${mo}mo`
  return `${Math.round((d / 365) * 10) / 10}y`.replace('.0y', 'y')
}

/** What each grade would do to this card: interval labels for the rating buttons. */
export async function previewIntervals(card: Card, now = Date.now()): Promise<Record<GradeValue, string>> {
  const s = await getScheduler()
  const out = {} as Record<GradeValue, string>
  for (const p of s.preview({ card: card.fsrs as never, now: new Date(now) })) {
    out[p.grade as GradeValue] = formatInterval((p.card as FsrsCard).dueAt.getTime() - now)
  }
  return out
}

/** A word counts as "known" when it has a card that FSRS expects to stay remembered for 3+ weeks. */
export const KNOWN_DAYS = 21
export function isKnown(c: Card): boolean {
  return c.fsrs.state === 2 && c.fsrs.scheduledDays >= KNOWN_DAYS
}
