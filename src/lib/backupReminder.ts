import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { usePrefs } from './prefs'

const DAY = 86_400_000
export const BACKUP_EVERY_DAYS = 30
export const SNOOZE_DAYS = 14

export interface BackupState {
  now: number
  /** When the last backup was saved (0 = never). */
  lastBackupAt: number
  snoozedUntil: number
  words: number
  /** When the oldest word was added. */
  oldest?: number
  /** Words added/edited and cards reviewed since the last backup. */
  changes: number
}

/**
 * A gentle, at most monthly nudge: only when there is something worth saving and nothing was saved
 * for a month (or never, once the notebook is a week old). "Later" hides it for two weeks.
 */
export function backupNudge(s: BackupState): 'never' | 'month' | null {
  if (s.words < 20 || s.changes === 0 || s.now < s.snoozedUntil) return null
  if (!s.lastBackupAt) return s.oldest !== undefined && s.now - s.oldest >= 7 * DAY ? 'never' : null
  return s.now - s.lastBackupAt >= BACKUP_EVERY_DAYS * DAY ? 'month' : null
}

/** "today", "yesterday", "5 days ago", "3 weeks ago", "2 months ago". */
export function agoLabel(then: number, now: number): string {
  const days = Math.floor((now - then) / DAY)
  if (days < 1) return 'today'
  if (days < 2) return 'yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`
  return `${Math.floor(days / 30)} months ago`
}

/** Today's backup nudge, if any (read from the database; the time is taken outside render). */
export function useBackupNudge() {
  const { lastBackupAt, backupSnoozedUntil } = usePrefs()
  return useLiveQuery(async () => {
    const now = Date.now()
    const words = await db.entries.count()
    const oldest = (await db.entries.orderBy('createdAt').first())?.createdAt
    const changes =
      (await db.entries.filter((e) => e.updatedAt > lastBackupAt).count()) +
      (await db.reviewLogs.where('reviewedAt').above(lastBackupAt).count())
    const state = { now, lastBackupAt, snoozedUntil: backupSnoozedUntil, words, oldest, changes }
    return { kind: backupNudge(state), ...state }
  }, [lastBackupAt, backupSnoozedUntil])
}
