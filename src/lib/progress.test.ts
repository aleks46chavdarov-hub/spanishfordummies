import { describe, expect, it } from 'vitest'
import type { Card, Entry, ReviewLog } from './db'
import {
  courseFill,
  courseLevelLabel,
  daySummary,
  masteryByLesson,
  retention,
  statusByEntry,
  trickyWords,
  vocabBand,
} from './progress'

const now = new Date('2026-12-11T10:00:00').getTime()
const DAY = 86_400_000

function card(entryId: string, state: 0 | 1 | 2 | 3, scheduledDays = 0, lapses = 0, dir: Card['direction'] = 'from-es'): Card {
  return {
    id: `${entryId}|bg|${dir}`,
    entryId,
    lang: 'bg',
    direction: dir,
    due: now,
    suspended: false,
    fsrs: {
      stability: 1,
      stabilityFast: 1,
      difficulty: 5,
      state,
      scheduleStatus: 0,
      dueAt: new Date(now),
      lastReviewAt: null,
      cardId: 0,
      reps: 1,
      lapses,
      scheduledDays,
    } as unknown as Card['fsrs'],
  }
}
const log = (entryId: string, rating: number, daysAgo = 0, prevState = 2): ReviewLog => ({
  id: `${entryId}-${rating}-${daysAgo}-${Math.random()}`,
  cardId: `${entryId}|bg|from-es`,
  entryId,
  rating,
  prevState,
  reviewedAt: now - daysAgo * DAY,
  elapsedMs: 8000,
  mode: 'flip',
})

describe('progress', () => {
  it('works out each word’s status from its cards', () => {
    const s = statusByEntry([
      card('a', 0),
      card('b', 1),
      card('c', 2, 30),
      card('c', 1, 0, 0, 'to-es'),
      card('d', 2, 5),
    ])
    expect(s.get('a')).toBeUndefined()
    expect(s.get('b')).toBe('learning')
    expect(s.get('c')).toBe('known')
    expect(s.get('d')).toBe('learning')
  })

  it('places vocabulary in a band', () => {
    expect(vocabBand(0)).toMatchObject({ band: 'A1', next: 'A2', toNext: 600, pct: 0 })
    expect(vocabBand(300).pct).toBeCloseTo(0.5)
    expect(vocabBand(1300)).toMatchObject({ band: 'B1', next: 'B2' })
    expect(vocabBand(9000)).toEqual({ band: 'C2', toNext: 0, pct: 1 })
  })

  it('labels and fills the course level', () => {
    expect(courseLevelLabel('A1.2')).toBe('A1 · second half')
    expect(courseFill('A1.2')).toEqual([0.75, 0, 0, 0, 0, 0])
    expect(courseFill('A2.1')).toEqual([1, 0.25, 0, 0, 0, 0])
  })

  it('measures retention without first sightings', () => {
    const logs = [log('a', 3), log('b', 1), log('c', 3, 0, 0), log('d', 1, 40)]
    expect(retention(logs, now - 30 * DAY)).toEqual({ reviews: 2, pct: 0.5 })
    expect(retention([], 0)).toEqual({ reviews: 0 })
  })

  it('summarises a day', () => {
    expect(daySummary([log('a', 3), log('b', 1), log('c', 4)])).toEqual({ cards: 3, pct: 2 / 3, minutes: 1 })
    expect(daySummary([])).toEqual({ cards: 0, pct: undefined, minutes: 0 })
  })

  it('finds tricky words, most forgotten first, skipping known ones', () => {
    const cards = [card('a', 3, 0, 2), card('b', 1), card('c', 2, 40, 3), card('d', 1)]
    const logs = [log('b', 1), log('b', 1), log('b', 1), log('a', 1), log('d', 1), log('d', 1, 0, 0), log('b', 1, 90)]
    expect(trickyWords(cards, logs, now).map((t) => [t.entryId, t.forgot, t.lapses])).toEqual([
      ['b', 3, 0],
      ['a', 1, 2],
    ])
  })

  it('counts mastery per lesson', () => {
    const e = (id: string, lessonId?: string) => ({ id, lessonId, archived: false }) as Entry
    const m = masteryByLesson([e('a', 'L'), e('b', 'L'), e('c', 'L'), e('d')], new Map([['a', 'known'], ['b', 'learning']]))
    expect(m.get('L')).toEqual({ total: 3, new: 1, learning: 1, known: 1 })
    expect(m.size).toBe(1)
  })
})
