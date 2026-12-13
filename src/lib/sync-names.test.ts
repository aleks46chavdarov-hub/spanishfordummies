import { describe, expect, it } from 'vitest'
import { notebookFileName, whenLabel } from './sync'

describe('the notebook file', () => {
  it('is named after the device and the time, so the newest is easy to pick', () => {
    expect(notebookFileName('iPhone', new Date(2026, 11, 13, 9, 5))).toBe('espanol-iphone-2026-12-13-0905.json')
    expect(notebookFileName('Windows computer', new Date(2026, 0, 2, 18, 40))).toBe('espanol-windows-computer-2026-01-02-1840.json')
  })
})

describe('whenLabel', () => {
  const now = new Date(2026, 11, 13, 16, 0).getTime()
  it('says today, yesterday, or the date', () => {
    expect(whenLabel(new Date(2026, 11, 13, 9, 5).getTime(), now)).toBe('today at 09:05')
    expect(whenLabel(new Date(2026, 11, 12, 21, 30).getTime(), now)).toBe('yesterday at 21:30')
    expect(whenLabel(new Date(2026, 11, 2, 8, 0).getTime(), now)).toBe('2 Dec at 08:00')
    expect(whenLabel(new Date(2025, 10, 20, 8, 0).getTime(), now)).toBe('20 Nov 2025')
  })
})
