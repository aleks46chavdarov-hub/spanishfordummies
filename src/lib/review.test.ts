import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, importBackup, parseBackup } from './backup'
import { db } from './db'
import { addEntry, emptyDraft } from './entries'
import { buildLessonSession, buildSession, cardId, ensureCards, formatInterval, Grade, lessonToRecap, queueStats, rateCard, undoRating } from './review'

const DAY = 86_400_000
const now = new Date('2026-12-11T10:00:00').getTime()

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function words(n: number) {
  for (let i = 0; i < n; i++) {
    await addEntry({ ...emptyDraft(), spanish: `palabra${i}`, bg: `дума${i}`, ...(i % 2 ? { en: `word${i}` } : {}) })
  }
}

describe('flashcards', () => {
  it('creates one card per translation × direction, only once', async () => {
    await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща', en: 'house' })
    await addEntry({ ...emptyDraft(), spanish: 'perro', bg: 'куче' })
    await addEntry({ ...emptyDraft(), spanish: 'sin traducción' })
    expect(await ensureCards(now)).toBe(6)
    expect(await ensureCards(now)).toBe(0)
    const ids = (await db.cards.toArray()).map((c) => c.id.split('|').slice(1).join('|')).sort()
    expect(ids).toEqual(['bg|from-es', 'bg|from-es', 'bg|to-es', 'bg|to-es', 'en|from-es', 'en|to-es'])
  })

  it('limits new cards per day and session size, one card per word', async () => {
    await words(30)
    await ensureCards(now)
    const s = await buildSession({ lang: 'bg', direction: 'mixed', newPerDay: 10, size: 20, now })
    expect(s).toHaveLength(10)
    expect(new Set(s.map((i) => i.entry.id)).size).toBe(10)
    // Mixed: new "produce the Spanish" cards wait until the word has been seen once.
    expect(s.every((i) => i.card.direction === 'from-es')).toBe(true)
    expect((await queueStats({ lang: 'bg', direction: 'mixed', newPerDay: 10, size: 20, now })).fresh).toBe(10)
  })

  it('brings in your own new words before imported ones (the starter pack)', async () => {
    for (let i = 0; i < 12; i++) await addEntry({ ...emptyDraft(), spanish: `importada${i}`, bg: `внос${i}` }, 'import')
    await addEntry({ ...emptyDraft(), spanish: 'ventana', bg: 'прозорец' }, 'typed')
    await addEntry({ ...emptyDraft(), spanish: 'puerta', bg: 'врата' }, 'paste')
    await ensureCards(now)
    const s = await buildSession({ lang: 'bg', direction: 'from-es', newPerDay: 5, size: 20, now })
    expect(s.slice(0, 2).map((i) => i.entry.spanish).sort()).toEqual(['puerta', 'ventana'])
    expect(s.slice(2).every((i) => i.entry.source === 'import')).toBe(true)
    expect(s).toHaveLength(5)
  })

  it('rates with FSRS, logs, counts toward the daily new limit, and undoes', async () => {
    await words(3)
    await ensureCards(now)
    const [first] = await buildSession({ lang: 'bg', direction: 'from-es', newPerDay: 10, size: 20, now })
    const again = await rateCard(first.card, Grade.Again, 'flip', 3000, now)
    expect(again.again).toBe(true) // back within the session
    expect(await db.reviewLogs.count()).toBe(1)
    expect((await queueStats({ lang: 'bg', direction: 'from-es', newPerDay: 2, size: 20, now })).fresh).toBe(1)

    await undoRating(again)
    expect(await db.reviewLogs.count()).toBe(0)
    expect((await db.cards.get(first.card.id))?.fsrs.state).toBe(0)

    const good = await rateCard(first.card, Grade.Good, 'type', 3000, now)
    expect(good.again).toBe(false)
    expect(good.card.due).toBeGreaterThan(now + DAY / 2)
    // Not due tomorrow morning; due a week later.
    const later = { lang: 'bg' as const, direction: 'from-es' as const, newPerDay: 0, size: 20 }
    expect((await queueStats({ ...later, now: now + 3600_000 })).due).toBe(0)
    expect((await queueStats({ ...later, now: now + 30 * DAY })).due).toBe(1)
  })

  it('skips cards of deleted words and of removed translations', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: 'gato', bg: 'котка', en: 'cat' })
    await ensureCards(now)
    await db.entries.update(id, { en: undefined })
    expect((await queueStats({ lang: 'en', direction: 'mixed', newPerDay: 10, size: 20, now })).fresh).toBe(0)
    expect((await queueStats({ lang: 'bg', direction: 'mixed', newPerDay: 10, size: 20, now })).fresh).toBe(1)
    await db.entries.delete(id)
    expect((await queueStats({ lang: 'bg', direction: 'mixed', newPerDay: 10, size: 20, now })).fresh).toBe(0)
  })

  it('keeps review progress through a backup round-trip', async () => {
    await words(2)
    await ensureCards(now)
    const c = await db.cards.get(cardId((await db.entries.toArray())[0].id, 'bg', 'from-es'))
    await rateCard(c!, Grade.Good, 'flip', 1000, now)
    const json = JSON.stringify(await exportBackup())

    await db.delete()
    await db.open()
    const r = await importBackup(parseBackup(json))
    expect(r.words).toBe(2)
    expect(r.cards).toBe(6)
    const back = await db.cards.get(c!.id)
    expect(back?.fsrs.dueAt).toBeInstanceOf(Date)
    expect(back?.fsrs.state).toBe(2)
    expect(await db.reviewLogs.count()).toBe(1)
    // The restored card can be reviewed again.
    await rateCard(back!, Grade.Good, 'flip', 1000, now + 10 * DAY)
  })

  it('recaps one lesson before class: all its words, any schedule, unknown first', async () => {
    const lessonA = 'A'
    await db.lessons.bulkAdd([
      { id: lessonA, date: '2026-12-01', title: 'Lección A', notes: '', photoIds: [], createdAt: 1 },
      { id: 'B', date: '2026-12-08', title: 'Lección B', notes: '', photoIds: [], createdAt: 2 },
    ])
    for (let i = 0; i < 12; i++) await addEntry({ ...emptyDraft(), spanish: `a${i}`, bg: `а${i}`, lessonId: lessonA })
    await addEntry({ ...emptyDraft(), spanish: 'sin bg', en: 'no bg', lessonId: lessonA })
    await addEntry({ ...emptyDraft(), spanish: 'otra', bg: 'друга', lessonId: 'B' })
    await addEntry({ ...emptyDraft(), spanish: 'suelta', bg: 'отделна' })
    await ensureCards(now)
    // One word of the lesson is reviewed and not due for days.
    const seen = (await db.entries.where('spanishFolded').equals('a0').first())!
    const card = (await db.cards.get(cardId(seen.id, 'bg', 'from-es')))!
    const rated = await rateCard(card, Grade.Easy, 'flip', 1000, now)
    expect(rated.card.due).toBeGreaterThan(now + DAY)

    const s = await buildLessonSession(lessonA, { lang: 'bg', direction: 'mixed', newPerDay: 0, size: 20, now })
    expect(s).toHaveLength(12) // every word with a Bulgarian translation, despite "0 new per day"
    expect(new Set(s.map((i) => i.entry.id)).size).toBe(12)
    expect(s.every((i) => i.entry.lessonId === lessonA)).toBe(true)
    expect(s.find((i) => i.entry.id === seen.id)?.card.id).toBe(card.id) // the reviewed card, though not due
    expect(s.filter((i) => i.entry.id !== seen.id).every((i) => i.card.direction === 'from-es')).toBe(true)
    expect(await buildLessonSession(lessonA, { lang: 'bg', direction: 'mixed', newPerDay: 0, size: 5, now })).toHaveLength(5)

    // The newest lesson with words comes first for the "Before class" card.
    expect(await lessonToRecap('bg')).toEqual({ id: 'B', title: 'Lección B', words: 1 })
    expect(await lessonToRecap('en')).toEqual({ id: lessonA, title: 'Lección A', words: 1 })
  })

  it('formats intervals', () => {
    expect(formatInterval(60_000)).toBe('1m')
    expect(formatInterval(3 * 3600_000)).toBe('3h')
    expect(formatInterval(4 * DAY)).toBe('4d')
    expect(formatInterval(60 * DAY)).toBe('2mo')
    expect(formatInterval(400 * DAY)).toBe('1.1y')
  })
})
