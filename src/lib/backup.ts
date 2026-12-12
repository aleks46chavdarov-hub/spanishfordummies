import { db, type Card, type Entry, type FileKind, type GrammarSheet, type Lesson, type LessonFile, type Photo, type PracticeLog, type ReviewLog } from './db'
import { fileKind, readFileText } from './files'
import { blobToDataUrl, dataUrlToBlob } from './images'
import { fold, tidy } from './text'
import { setPrefs } from './prefs'
import { fixWordDetails } from './wordFix'
import { shareOrDownload } from './share'

/** File format for backups and starter packs. */
export interface BackupFile {
  format: 'espanol-for-dummies'
  /** 1: words, lessons, grammar. 2: + flashcard progress (cards, review logs). 3: + lesson photos. 4: + lesson files, practice answers. */
  version: 1 | 2 | 3 | 4
  kind: 'backup' | 'starter-pack'
  exportedAt: string
  entries: Partial<Entry>[]
  lessons: Lesson[]
  grammarSheets: GrammarSheet[]
  cards?: Card[]
  reviewLogs?: ReviewLog[]
  photos?: BackupPhoto[]
  files?: BackupAttachment[]
  practiceLogs?: PracticeLog[]
}

/** A lesson photo in a backup file: the picture (and its thumbnail) as data: URLs. */
export interface BackupPhoto {
  id: string
  lessonId?: string
  createdAt: number
  data: string
  thumb?: string
}

/** A lesson or library file in a backup file: the file as a data: URL, plus the text read from it. */
export interface BackupAttachment {
  id: string
  lessonId?: string
  name: string
  type: string
  kind: FileKind
  createdAt: number
  data: string
  text?: string
}

export interface ImportResult {
  words: number
  lessons: number
  sheets: number
  skipped: number
  cards: number
  photos: number
  files: number
}

export async function exportBackup(): Promise<BackupFile> {
  const [entries, lessons, grammarSheets, cards, reviewLogs, photos, files, practiceLogs] = await Promise.all([
    db.entries.toArray(),
    db.lessons.toArray(),
    db.grammarSheets.toArray(),
    db.cards.toArray(),
    db.reviewLogs.toArray(),
    db.photos.toArray(),
    db.files.toArray(),
    db.practiceLogs.toArray(),
  ])
  const ids = new Set(entries.map((e) => e.id))
  return {
    format: 'espanol-for-dummies',
    version: 4,
    kind: 'backup',
    exportedAt: new Date().toISOString(),
    entries,
    lessons,
    grammarSheets,
    cards: cards.filter((c) => ids.has(c.entryId)),
    reviewLogs,
    photos: await Promise.all(photos.map(encodePhoto)),
    files: await Promise.all(files.map(encodeAttachment)),
    practiceLogs,
  }
}

export async function encodeAttachment(f: LessonFile): Promise<BackupAttachment> {
  return { id: f.id, lessonId: f.lessonId, name: f.name, type: f.type, kind: f.kind, createdAt: f.createdAt, data: await blobToDataUrl(f.blob), text: f.text }
}

/** A file from a backup, or null when it's damaged. Its text is read again if the backup didn't have it. */
export async function decodeAttachment(a: BackupAttachment): Promise<LessonFile | null> {
  if (!a?.id || !a.name || !a.data) return null
  let blob: Blob
  try {
    blob = dataUrlToBlob(a.data)
  } catch {
    return null
  }
  const kind = a.kind ?? fileKind(a.name, a.type)
  const f: LessonFile = { id: a.id, name: a.name, type: a.type ?? blob.type, size: blob.size, blob, kind, createdAt: a.createdAt ?? Date.now() }
  if (a.lessonId) f.lessonId = a.lessonId
  const text = a.text ?? (await readFileText(blob, kind))
  if (text) f.text = text
  return f
}

export async function encodePhoto(p: Photo): Promise<BackupPhoto> {
  return {
    id: p.id,
    lessonId: p.lessonId,
    createdAt: p.createdAt,
    data: await blobToDataUrl(p.blob),
    thumb: p.thumb ? await blobToDataUrl(p.thumb) : undefined,
  }
}

/** A photo from a backup file, or null when the picture is damaged. */
export function decodePhoto(p: BackupPhoto): Photo | null {
  let blob: Blob
  try {
    blob = dataUrlToBlob(p.data)
  } catch {
    return null
  }
  let thumb: Blob | undefined
  try {
    thumb = p.thumb ? dataUrlToBlob(p.thumb) : undefined
  } catch {
    thumb = undefined // the list shows the photo itself instead
  }
  return { id: p.id, lessonId: p.lessonId, createdAt: p.createdAt ?? Date.now(), blob, thumb }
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
  const result: ImportResult = { words: 0, lessons: 0, sheets: 0, skipped: 0, cards: 0, photos: 0, files: 0 }
  const now = Date.now()
  // Files are unpacked first: reading a Word file's text can't happen inside a database transaction.
  const incoming: LessonFile[] = []
  for (const raw of file.files ?? []) {
    const f = await decodeAttachment(raw)
    if (f) incoming.push(f)
  }

  await db.transaction('rw', [db.entries, db.lessons, db.grammarSheets, db.cards, db.reviewLogs, db.photos, db.files, db.practiceLogs], async () => {
    const existing = await db.entries.toArray()
    const ids = new Set(existing.map((e) => e.id))
    const keys = new Set(existing.map((e) => `${e.spanishFolded}|${e.type}`))

    const addedLessons: string[] = []
    for (const lesson of file.lessons) {
      if (!lesson?.id || (await db.lessons.get(lesson.id))) continue
      await db.lessons.add({ ...lesson, photoIds: lesson.photoIds ?? [], notes: lesson.notes ?? '' })
      addedLessons.push(lesson.id)
      result.lessons++
    }

    // Lesson photos: added when new and their lesson is here (never replaces a photo you have).
    const havePhotos = new Set(await db.photos.toCollection().primaryKeys())
    for (const raw of file.photos ?? []) {
      if (!raw?.id || !raw.lessonId || havePhotos.has(raw.id)) continue
      const lesson = await db.lessons.get(raw.lessonId)
      const photo = lesson && decodePhoto(raw)
      if (!lesson || !photo) continue
      await db.photos.add(photo)
      havePhotos.add(photo.id)
      if (!lesson.photoIds.includes(photo.id)) await db.lessons.update(lesson.id, { photoIds: [...lesson.photoIds, photo.id] })
      result.photos++
    }
    // Lesson files: added when new. A file whose lesson isn't here goes to the grammar library.
    const haveFiles = new Set(await db.files.toCollection().primaryKeys())
    for (const f of incoming) {
      if (haveFiles.has(f.id)) continue
      if (f.lessonId && !(await db.lessons.get(f.lessonId))) delete f.lessonId
      await db.files.add(f)
      haveFiles.add(f.id)
      result.files++
    }
    const havePractice = new Set(await db.practiceLogs.toCollection().primaryKeys())
    await db.practiceLogs.bulkAdd((file.practiceLogs ?? []).filter((l) => l?.id && l.topic && !havePractice.has(l.id)))

    // New lessons only list photos that really arrived (older backups had no photos in them).
    for (const id of addedLessons) {
      const lesson = await db.lessons.get(id)
      if (lesson && lesson.photoIds.some((p) => !havePhotos.has(p))) {
        await db.lessons.update(id, { photoIds: lesson.photoIds.filter((p) => havePhotos.has(p)) })
      }
    }

    const toAdd: Entry[] = []
    for (const raw of file.entries) {
      const spanish = tidy(raw.spanish)
      if (!spanish) {
        result.skipped++
        continue
      }
      const entry: Entry = {
        ...raw,
        id: raw.id ?? crypto.randomUUID(),
        spanish,
        spanishFolded: fold(spanish),
        type: raw.type ?? 'other',
        tags: raw.tags ?? [],
        source: raw.source ?? 'import',
        createdAt: raw.createdAt ?? now,
        updatedAt: raw.updatedAt ?? now,
        archived: raw.archived ?? false,
      }
      // A backup from an older version of the app gets the same repair as the words on the phone.
      fixWordDetails(entry)
      const key = `${entry.spanishFolded}|${entry.type}`
      if (ids.has(entry.id) || keys.has(key)) {
        result.skipped++
        continue
      }
      ids.add(entry.id)
      keys.add(key)
      toAdd.push(entry)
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
  const how = await shareBackup()
  if (how !== 'cancelled') setPrefs({ lastBackupAt: Date.now(), backupSnoozedUntil: 0 })
  return how
}

async function shareBackup(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await exportBackup()
  const name = `espanol-backup-${data.exportedAt.slice(0, 10)}.json`
  return shareOrDownload(new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' }), 'Español for Dummies backup')
}
