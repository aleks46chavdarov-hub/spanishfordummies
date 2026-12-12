import { describe, expect, it } from 'vitest'
import type { PracticeLog } from './db'
import { ALL_TOPICS, skillLabel, skillLink, skillScores, skillWord } from './practiceLog'

const log = (topic: string, right: boolean, at: number): PracticeLog => ({ id: `${topic}-${at}`, topic, right, at })

describe('grammar scores', () => {
  it('scores each topic from its most recent answers, weakest first', () => {
    const logs = [
      // ser / estar: 20 old wrong answers, then 20 recent right ones → only the recent ones count.
      ...Array.from({ length: 20 }, (_, i) => log('ex:ser-estar', false, i)),
      ...Array.from({ length: 20 }, (_, i) => log('ex:ser-estar', true, 100 + i)),
      log('verb:stem', true, 5),
      log('verb:stem', false, 6),
      log('num:time', false, 7),
    ]
    const scores = skillScores(logs)
    expect(scores.map((s) => [s.topic, s.right, s.total])).toEqual([
      ['num:time', 0, 1],
      ['verb:stem', 1, 2],
      ['ex:ser-estar', 20, 20],
    ])
    expect(scores[2]).toMatchObject({ label: 'ser / estar', pct: 1, last: 119, to: '/practice/exercises?kind=choice&topics=ser-estar' })
  })

  it('names topics and links to the right practice', () => {
    expect(skillLabel('ex:hay')).toBe('hay / tener / está')
    expect(skillLabel('verb:go')).toBe('-go verbs (tengo, hago)')
    expect(skillLabel('something-new')).toBe('something-new')
    expect(skillLink('ex:nouns')).toBe('/practice/exercises?kind=nouns')
    expect(skillLink('verb:irregular')).toBe('/practice/verbs?group=irregular')
    expect(skillLink('num:digits')).toBe('/practice/numbers?mode=digits')
    expect(ALL_TOPICS).toContain('ex:ser-estar')
    expect(ALL_TOPICS).toContain('num:time')
    expect(skillWord({ pct: 1, total: 3 })).toBe('Just started')
    expect(skillWord({ pct: 0.95, total: 20 })).toBe('Solid')
    expect(skillWord({ pct: 0.5, total: 20 })).toBe('Needs practice')
  })
})
