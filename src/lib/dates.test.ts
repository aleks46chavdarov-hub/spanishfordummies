import { describe, expect, it } from 'vitest'
import { monthGrid } from './dates'

describe('monthGrid', () => {
  it('starts on a Monday and covers whole weeks', () => {
    const days = monthGrid(2026, 11) // December 2026
    expect(days[0].getDay()).toBe(1)
    expect(days.length % 7).toBe(0)
    expect(days.some((d) => d.getMonth() === 11 && d.getDate() === 31)).toBe(true)
  })
})
