/**
 * Phone & computer: one notebook on two devices, without an account or a server. A device sends its whole notebook
 * as a file (AirDrop, iCloud Drive, a download); the other device merges it (see importBackup: nothing is lost,
 * the newest change wins, deletions travel too). The file is also a full backup.
 */
import { exportBackup, importBackup, parseBackup, thisDevice, type ImportResult } from './backup'
import { describeChanges } from './importFile'
import { setPrefs } from './prefs'
import { shareOrDownload } from './share'

const pad = (n: number) => String(n).padStart(2, '0')

/** "espanol-iphone-2026-12-13-1640.json": the device and the time, so the newest file is easy to pick. */
export function notebookFileName(device: string, at: Date): string {
  const slug = device.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'device'
  return `espanol-${slug}-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}.json`
}

/** Sends this notebook: the share sheet on a phone (AirDrop, Save to Files), a download on a computer. */
export async function sendNotebook(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await exportBackup()
  const name = notebookFileName(data.device!.name, new Date(data.exportedAt))
  const how = await shareOrDownload(new File([JSON.stringify(data)], name, { type: 'application/json' }), 'Español for Dummies notebook')
  if (how !== 'cancelled') {
    const now = Date.now()
    // The file holds everything, so it's a backup too.
    setPrefs({ lastSentAt: now, lastBackupAt: now, backupSnoozedUntil: 0 })
  }
  return how
}

export interface Received {
  /** "iPhone", "Mac"… ('' for a backup made before devices were named). */
  from: string
  /** When the other device made the file. */
  sentAt: number
  result: ImportResult
  /** "12 new words, 3 words updated…" ('' when nothing was new). */
  summary: string
}

/** Merges the other device's notebook into this one. Throws with a friendly message. */
export async function receiveNotebook(file: File): Promise<Received> {
  const data = parseBackup(await file.text())
  if (data.device && data.device.id === thisDevice().id) {
    throw new Error('This file was sent from this device. Choose the one from your other device.')
  }
  const result = await importBackup(data)
  const from = data.device?.name ?? ''
  const sentAt = Date.parse(data.exportedAt) || 0
  setPrefs({ lastGotAt: Date.now(), lastGotFrom: from, lastGotSentAt: sentAt })
  return { from, sentAt, result, summary: describeChanges(result) }
}

/** "today at 16:40", "yesterday at 09:05", "12 Dec at 18:00", "12 Dec 2025". */
export function whenLabel(at: number, now = Date.now()): string {
  const d = new Date(at)
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const day = (t: number) => {
    const x = new Date(t)
    return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  }
  const days = Math.round((day(now) - day(at)) / 86_400_000)
  if (days === 0) return `today at ${time}`
  if (days === 1) return `yesterday at ${time}`
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}) })
  return d.getFullYear() !== new Date(now).getFullYear() ? date : `${date} at ${time}`
}
