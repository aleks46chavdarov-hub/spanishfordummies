import { describe, expect, it } from 'vitest'
import { agoLabel, backupNudge, type BackupState } from './backupReminder'

const DAY = 86_400_000
const now = new Date('2026-12-11T10:00:00').getTime()
const base: BackupState = { now, lastBackupAt: 0, snoozedUntil: 0, words: 352, oldest: now - 10 * DAY, changes: 5 }

describe('backup reminder', () => {
  it('asks for a first backup once the notebook is a week old', () => {
    expect(backupNudge(base)).toBe('never')
    expect(backupNudge({ ...base, oldest: now - 3 * DAY })).toBeNull()
    expect(backupNudge({ ...base, words: 5 })).toBeNull()
  })
  it('reminds once a month, only if something changed', () => {
    expect(backupNudge({ ...base, lastBackupAt: now - 10 * DAY })).toBeNull()
    expect(backupNudge({ ...base, lastBackupAt: now - 31 * DAY })).toBe('month')
    expect(backupNudge({ ...base, lastBackupAt: now - 31 * DAY, changes: 0 })).toBeNull()
  })
  it('stays quiet while snoozed', () => {
    expect(backupNudge({ ...base, snoozedUntil: now + DAY })).toBeNull()
  })
  it('says how long ago', () => {
    expect(agoLabel(now - 1000, now)).toBe('today')
    expect(agoLabel(now - DAY, now)).toBe('yesterday')
    expect(agoLabel(now - 5 * DAY, now)).toBe('5 days ago')
    expect(agoLabel(now - 35 * DAY, now)).toBe('5 weeks ago')
    expect(agoLabel(now - 90 * DAY, now)).toBe('3 months ago')
  })
})
