import { db, type Card, type Entry, type GrammarSheet, type Lesson, type ReviewLog } from './db'
import { fold, tidy } from './text'
import { setPrefs } from './prefs'

/** File format for backups and starter packs. */
export interface BackupFile {
  format: 'espanol-for-dummies'
  /** 1: words, lessons, grammar. 2: + flashcard progress (cards, review logs). */
  version: 1 | 2
  kind: 'backup' | 'starter-pack'
  exportedAt: string
  entries: Partial<Entry>[]
  lessons: Lesson[]
  grammarSheets: GrammarSheet[]
  cards?: Card[]
  reviewLogs?: ReviewLog[]
}

export interface ImportResult {
  words: number
  lessons: number
  sheets: number
  skipped: number
  cards: number
}

export async function exportBackup(): Promise<BackupFile> {
  const [entries, lessons, grammarSheets, cards, reviewLogs] = await Promise.all([
    db.entries.toArray(),
    db.lessons.toArray(),
    db.grammarSheets.toArray(),
    db.cards.toArray(),
    db.reviewLogs.toArray(),
  ])
  const ids = new Set(entries.map((e) => e.id))
  return {
    format: 'espanol-for-dummies',
    version: 2,
    kind: 'backup',
    exportedAt: new Date().toISOString(),
    entries,
    lessons,
    grammarSheets,
    cards: cards.filter((c) => ids.has(c.entryId)),
    reviewLogs,
  }
}

export function parseBackup(text: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("This file isn't a valid backup (it's not JSON).")
  }
  const f = data as Partial<BackupFile>
  if (f?.format !== 'espanol-for-dummies' || !Array.isArray(f.entries)) {
    throw new Error("This file isn't an Español for Dummies backup or starter pack.")
  }
  return { lessons: [], grammarSheets: [], ...f } as BackupFile
}

/**
 * Merge a backup/starter pack into the notebook. Never overwrites words you already have:
 * a word is skipped when its id exists or the same Spanish word of the same type is already there.
 * Grammar sheets from the file replace older copies of the same sheet.
 */
export async function importBackup(file: BackupFile): Promise<ImportResult> {
  const result: ImportResult = { words: 0, lessons: 0, sheets: 0, skipped: 0, cards: 0 }
  const now = Date.now()

  await db.transaction('rw', [db.entries, db.lessons, db.grammarSheets, db.cards, db.reviewLogs], async () => {
    const existing = await db.entries.toArray()
    const ids = new Set(existing.map((e) => e.id))
    const keys = new Set(existing.map((e) => `${e.spanishFolded}|${e.type}`))

    for (const lesson of file.lessons) {
      if (!lesson?.id || (await db.lessons.get(lesson.id))) continue
      await db.lessons.add({ ...lesson, photoIds: lesson.photoIds ?? [], notes: lesson.notes ?? '' })
      result.lessons++
    }

    const toAdd: Entry[] = []
    for (const raw of file.entries) {
      const spanish = tidy(raw.spanish)
      if (!spanish) {
        result.skipped++
        continue
      }
      const type = raw.type ?? 'other'
      const key = `${fold(spanish)}|${type}`
      const id = raw.id ?? crypto.randomUUID()
      if (ids.has(id) || keys.has(key)) {
        result.skipped++
        continue
      }
      ids.add(id)
      keys.add(key)
      toAdd.push({
        ...raw,
        id,
        spanish,
        spanishFolded: fold(spanish),
        type,
        tags: raw.tags ?? [],
        source: raw.source ?? 'import',
        createdAt: raw.createdAt ?? now,
        updatedAt: raw.updatedAt ?? now,
        archived: raw.archived ?? false,
      })
    }
    await db.entries.bulkAdd(toAdd)
    result.words = toAdd.length

    if (file.grammarSheets.length) {
      await db.grammarSheets.bulkPut(file.grammarSheets)
      result.sheets = file.grammarSheets.length
    }

    // Flashcard progress: only for words that were added by this import (never overwrite progress you have).
    const added = new Set(toAdd.map((e) => e.id))
    const haveCards = new Set(await db.cards.toCollection().primaryKeys())
    const cards = (file.cards ?? []).filter((c) => c?.id && added.has(c.entryId) && !haveCards.has(c.id)).map(reviveCard)
    await db.cards.bulkAdd(cards)
    result.cards = cards.length
    const cardIds = new Set(cards.map((c) => c.id))
    const haveLogs = new Set(await db.reviewLogs.toCollection().primaryKeys())
    await db.reviewLogs.bulkAdd((file.reviewLogs ?? []).filter((l) => l?.id && cardIds.has(l.cardId) && !haveLogs.has(l.id)))
  })

  return result
}

/** JSON turns dates into strings; FSRS needs real Dates back. */
function reviveCard(c: Card): Card {
  const date = (v: unknown) => (v == null ? null : new Date(v as string))
  return { ...c, fsrs: { ...c.fsrs, dueAt: date(c.fsrs.dueAt)!, lastReviewAt: date(c.fsrs.lastReviewAt) } }
}

/** Save a backup: the iPhone share sheet (to Files / iCloud Drive) when available, else a download. */
export async function saveBackupFile(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const how = await shareOrDownload()
  if (how !== 'cancelled') setPrefs({ lastBackupAt: Date.now(), backupSnoozedUntil: 0 })
  return how
}

async function shareOrDownload(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await exportBackup()
  const name = `espanol-backup-${data.exportedAt.slice(0, 10)}.json`
  const file = new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Español for Dummies backup' })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
