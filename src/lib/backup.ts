import {
  asMerge,
  db,
  deletionId,
  type Card,
  type Deletion,
  type Entry,
  type FileKind,
  type GrammarSheet,
  type Lesson,
  type LessonFile,
  type Photo,
  type PracticeLog,
  type ReviewLog,
  type SyncedTable,
} from './db'
import { fileKind, readFileText } from './files'
import { blobToDataUrl, dataUrlToBlob } from './images'
import { deviceName } from './install'
import { fold, tidy } from './text'
import { getPrefs, setPrefs } from './prefs'
import { fixWordDetails } from './wordFix'
import { shareOrDownload } from './share'

/** File format for backups, starter packs and the notebook sent between a phone and a computer. */
export interface BackupFile {
  format: 'espanol-for-dummies'
  /**
   * 1: words, lessons, grammar. 2: + flashcard progress (cards, review logs). 3: + lesson photos. 4: + lesson files,
   * practice answers. 5: + deleted things and the device that made the file, so two devices can share one notebook.
   */
  version: 1 | 2 | 3 | 4 | 5
  kind: 'backup' | 'starter-pack'
  exportedAt: string
  /** The device that made the file (version 5). */
  device?: { id: string; name: string }
  entries: Partial<Entry>[]
  lessons: Lesson[]
  grammarSheets: GrammarSheet[]
  cards?: Card[]
  reviewLogs?: ReviewLog[]
  photos?: BackupPhoto[]
  files?: BackupAttachment[]
  practiceLogs?: PracticeLog[]
  /** Things deleted on that device (version 5): they're deleted here too when the file is merged. */
  deletions?: Deletion[]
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
  updatedAt?: number
  data: string
  text?: string
}

/** What a merge did. */
export interface ImportResult {
  /** New words. */
  words: number
  /** Words replaced by a newer version (edited on the other device). */
  changed: number
  /** Words not added: empty, or the same word is already in the notebook. */
  skipped: number
  lessons: number
  lessonsChanged: number
  /** Grammar sheets added or updated. */
  sheets: number
  /** Flashcards added or brought up to date (progress made on the other device). */
  cards: number
  /** Review answers added (the calendar and stats count both devices). */
  reviews: number
  /** Practice answers added. */
  practice: number
  photos: number
  files: number
  filesChanged: number
  /** Words, lessons, photos and files deleted because they were deleted on the other device. */
  deleted: number
}

/** This device, as written into the files it makes. Its id is made once. */
export function thisDevice(): { id: string; name: string } {
  let { deviceId } = getPrefs()
  if (!deviceId) {
    deviceId = crypto.randomUUID()
    setPrefs({ deviceId })
  }
  return { id: deviceId, name: deviceName() }
}

export async function exportBackup(): Promise<BackupFile> {
  const [entries, lessons, grammarSheets, cards, reviewLogs, photos, files, practiceLogs, deletions] = await Promise.all([
    db.entries.toArray(),
    db.lessons.toArray(),
    db.grammarSheets.toArray(),
    db.cards.toArray(),
    db.reviewLogs.toArray(),
    db.photos.toArray(),
    db.files.toArray(),
    db.practiceLogs.toArray(),
    db.deletions.toArray(),
  ])
  const ids = new Set(entries.map((e) => e.id))
  return {
    format: 'espanol-for-dummies',
    version: 5,
    kind: 'backup',
    exportedAt: new Date().toISOString(),
    device: thisDevice(),
    entries,
    lessons,
    grammarSheets,
    cards: cards.filter((c) => ids.has(c.entryId)),
    reviewLogs,
    photos: await Promise.all(photos.map(encodePhoto)),
    files: await Promise.all(files.map(encodeAttachment)),
    practiceLogs,
    deletions,
  }
}

export async function encodeAttachment(f: LessonFile): Promise<BackupAttachment> {
  return {
    id: f.id,
    lessonId: f.lessonId,
    name: f.name,
    type: f.type,
    kind: f.kind,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
    data: await blobToDataUrl(f.blob),
    text: f.text,
  }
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
  if (a.updatedAt) f.updatedAt = a.updatedAt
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

/** When a record last changed. Files from older versions have no updatedAt: their creation time (or 0) counts. */
const changedAt = {
  entries: (e: Partial<Entry>) => e.updatedAt ?? e.createdAt ?? 0,
  cards: (c: Partial<Card>) => c.updatedAt ?? (c.fsrs?.lastReviewAt ? new Date(c.fsrs.lastReviewAt).getTime() : 0),
  lessons: (l: Partial<Lesson>) => l.updatedAt ?? l.createdAt ?? 0,
  grammarSheets: (s: Partial<GrammarSheet>) => s.updatedAt ?? 0,
  files: (f: { updatedAt?: number; createdAt?: number }) => f.updatedAt ?? f.createdAt ?? 0,
  photos: (p: Partial<Photo>) => p.createdAt ?? 0,
  reviewLogs: (l: Partial<ReviewLog>) => l.reviewedAt ?? 0,
  practiceLogs: (l: Partial<PracticeLog>) => l.at ?? 0,
} satisfies Record<SyncedTable, (r: never) => number>

/** Deletions of these are counted in "N deleted" (reviews and practice answers are only undone ratings). */
const VISIBLE: SyncedTable[] = ['entries', 'lessons', 'photos', 'files']

/** The same data, ignoring when it changed (and the file itself, for attachments). */
function sameData(a: object, b: object): boolean {
  return canon(a) === canon(b)
}
function canon(v: unknown): string {
  if (v instanceof Date) return JSON.stringify(v.getTime())
  if (v instanceof Blob) return '"blob"'
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    const keys = Object.keys(o)
      .filter((k) => o[k] !== undefined && k !== 'updatedAt' && k !== 'spanishFolded' && k !== 'photoIds' && k !== 'due')
      .sort()
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v) ?? 'null'
}

/** Rows of a list with an id, each id once. */
function byId<T extends { id?: string }>(rows: (T | null | undefined)[] | undefined): T[] {
  const seen = new Map<string, T>()
  for (const r of rows ?? []) if (r?.id && typeof r.id === 'string' && !seen.has(r.id)) seen.set(r.id, r)
  return [...seen.values()]
}

/**
 * Merges a backup, a starter pack or the other device's notebook into this one. Nothing is lost:
 * - new words, lessons, photos and files are added;
 * - when both have the same thing, the newest change wins (an edit, a review, a rename);
 * - review and practice answers from both are kept;
 * - things deleted on the other device are deleted here too, unless they changed here after that;
 * - the same word added on both devices separately is kept once.
 * Importing the same file twice changes nothing.
 */
export async function importBackup(file: BackupFile): Promise<ImportResult> {
  const result: ImportResult = {
    words: 0,
    changed: 0,
    skipped: 0,
    lessons: 0,
    lessonsChanged: 0,
    sheets: 0,
    cards: 0,
    reviews: 0,
    practice: 0,
    photos: 0,
    files: 0,
    filesChanged: 0,
    deleted: 0,
  }
  const now = Date.now()

  // Files are unpacked first (only new or changed ones): reading a Word file's text can't happen inside a database transaction.
  const fileTimes = new Map((await db.files.toArray()).map((f) => [f.id, changedAt.files(f)]))
  const incoming: LessonFile[] = []
  for (const raw of byId(file.files)) {
    const have = fileTimes.get(raw.id)
    if (have !== undefined && changedAt.files(raw) <= have) continue
    const f = await decodeAttachment(raw)
    if (f) incoming.push(f)
  }

  const tables = [db.entries, db.lessons, db.grammarSheets, db.cards, db.reviewLogs, db.photos, db.files, db.practiceLogs, db.deletions]
  await asMerge(() =>
    db.transaction('rw', tables, async () => {
      // 1. Deletions: the other device's are remembered here too, and applied.
      const deletedAt = new Map((await db.deletions.toArray()).map((d) => [d.id, d.at]))
      const fresh: Deletion[] = []
      for (const d of file.deletions ?? []) {
        if (!d || !(d.table in changedAt) || typeof d.key !== 'string' || !Number.isFinite(d.at)) continue
        const id = deletionId(d.table, d.key)
        if ((deletedAt.get(id) ?? -Infinity) >= d.at) continue
        deletedAt.set(id, d.at)
        fresh.push({ id, table: d.table, key: d.key, at: d.at })
      }
      await db.deletions.bulkPut(fresh)
      /** Deleted (on either device) after this version of it was made. */
      const gone = (table: SyncedTable, key: string, time = 0) => {
        const at = deletedAt.get(deletionId(table, key))
        return at !== undefined && at >= time
      }
      for (const d of fresh) {
        const table = db.table(d.table)
        const rec = await table.get(d.key)
        // Changed here after it was deleted there: it stays.
        if (!rec || (changedAt[d.table] as (r: unknown) => number)(rec) > d.at) continue
        await table.delete(d.key)
        if (VISIBLE.includes(d.table)) result.deleted++
      }

      // 2. Lessons.
      for (const raw of byId(file.lessons)) {
        const lesson: Lesson = {
          ...raw,
          photoIds: raw.photoIds ?? [],
          notes: raw.notes ?? '',
          createdAt: raw.createdAt ?? now,
          updatedAt: changedAt.lessons(raw),
        }
        if (gone('lessons', lesson.id, lesson.updatedAt)) continue
        const local = await db.lessons.get(lesson.id)
        if (!local) {
          await db.lessons.add(lesson)
          result.lessons++
        } else if (lesson.updatedAt! > changedAt.lessons(local) && !sameData(local, lesson)) {
          await db.lessons.put(lesson)
          result.lessonsChanged++
        }
      }

      // 3. Lesson photos: new ones are added (a photo never changes). A photo needs its lesson.
      const havePhotos = new Set(await db.photos.toCollection().primaryKeys())
      for (const raw of byId(file.photos)) {
        if (!raw.lessonId || havePhotos.has(raw.id) || gone('photos', raw.id)) continue
        const photo = (await db.lessons.get(raw.lessonId)) && decodePhoto(raw)
        if (!photo) continue
        await db.photos.add(photo)
        havePhotos.add(photo.id)
        result.photos++
      }

      // 4. Lesson files: new ones are added; a renamed or moved file takes its newest name and place.
      // A file whose lesson isn't here goes to the grammar library.
      for (const f of incoming) {
        const time = changedAt.files(f)
        if (gone('files', f.id, time)) continue
        if (f.lessonId && !(await db.lessons.get(f.lessonId))) delete f.lessonId
        const local = await db.files.get(f.id)
        if (!local) {
          await db.files.add({ ...f, updatedAt: time })
          result.files++
          continue
        }
        const next: LessonFile = { ...local, name: f.name, updatedAt: time }
        if (f.lessonId) next.lessonId = f.lessonId
        else delete next.lessonId
        await db.files.put(next)
        if (local.name !== next.name || local.lessonId !== next.lessonId) result.filesChanged++
      }

      // 5. Practice answers: both devices' are kept.
      const havePractice = new Set(await db.practiceLogs.toCollection().primaryKeys())
      const practice = byId(file.practiceLogs).filter((l) => l.topic && !havePractice.has(l.id) && !gone('practiceLogs', l.id))
      await db.practiceLogs.bulkAdd(practice)
      result.practice = practice.length

      // 6. Words.
      const existing = await db.entries.toArray()
      const mine = new Map(existing.map((e) => [e.id, e]))
      const incomingIds = new Set(file.entries.map((e) => e?.id).filter(Boolean))
      // The same word added on both devices separately (or a list imported twice) has two ids: it's kept once.
      const twins = new Set(existing.filter((e) => !incomingIds.has(e.id)).map((e) => `${e.spanishFolded}|${e.type}`))
      const words: Entry[] = []
      const seen = new Set<string>()
      for (const raw of file.entries) {
        const spanish = tidy(raw?.spanish)
        if (!spanish) {
          result.skipped++
          continue
        }
        const time = changedAt.entries(raw)
        const entry: Entry = {
          ...raw,
          id: raw.id ?? crypto.randomUUID(),
          spanish,
          spanishFolded: fold(spanish),
          type: raw.type ?? 'other',
          tags: raw.tags ?? [],
          source: raw.source ?? 'import',
          createdAt: raw.createdAt ?? now,
          updatedAt: raw.updatedAt ?? raw.createdAt ?? now,
          archived: raw.archived ?? false,
        }
        // A backup from an older version of the app gets the same repair as the words on the phone.
        fixWordDetails(entry)
        if (seen.has(entry.id) || gone('entries', entry.id, time)) continue
        seen.add(entry.id)
        const local = mine.get(entry.id)
        if (local) {
          if (time > changedAt.entries(local) && !sameData(local, entry)) {
            words.push(entry)
            result.changed++
          }
          continue
        }
        if (twins.has(`${entry.spanishFolded}|${entry.type}`)) {
          result.skipped++
          continue
        }
        words.push(entry)
        result.words++
      }
      await db.entries.bulkPut(words)

      // 7. Grammar sheets: a newer version replaces yours (the starter pack's sheets replace older copies of the same sheet).
      for (const s of byId(file.grammarSheets)) {
        const time = changedAt.grammarSheets(s)
        if (gone('grammarSheets', s.id, time)) continue
        const local = await db.grammarSheets.get(s.id)
        if (local && (time < changedAt.grammarSheets(local) || sameData(local, s))) continue
        await db.grammarSheets.put({ ...s, updatedAt: time })
        result.sheets++
      }

      // 8. Flashcards (for words that are here): the newest progress wins, a review on either device.
      const wordIds = new Set(await db.entries.toCollection().primaryKeys())
      const myCards = new Map((await db.cards.toArray()).map((c) => [c.id, c]))
      const cards: Card[] = []
      for (const raw of byId(file.cards)) {
        if (!raw.fsrs || !wordIds.has(raw.entryId)) continue
        const card = reviveCard(raw)
        const time = changedAt.cards(card)
        const local = myCards.get(card.id)
        if (local && (time <= changedAt.cards(local) || sameData(local, card))) continue
        cards.push({ ...card, updatedAt: time })
      }
      await db.cards.bulkPut(cards)
      result.cards = cards.length

      // 9. Review answers: both devices' are kept.
      const haveLogs = new Set(await db.reviewLogs.toCollection().primaryKeys())
      const logs = byId(file.reviewLogs).filter((l) => l.cardId && !haveLogs.has(l.id) && !gone('reviewLogs', l.id))
      await db.reviewLogs.bulkAdd(logs)
      result.reviews = logs.length

      // 10. Tidy up: each lesson lists exactly the photos it has, in the order they were taken (the same list on
      // both devices), and words and files never point to a lesson that isn't here.
      const lessons = await db.lessons.toArray()
      for (const lesson of lessons) {
        const photoIds = (await db.photos.where('lessonId').equals(lesson.id).sortBy('createdAt')).map((p) => p.id)
        if (photoIds.join() !== lesson.photoIds.join()) await db.lessons.update(lesson.id, { photoIds })
      }
      const lessonIds = new Set(lessons.map((l) => l.id))
      await db.entries.filter((e) => !!e.lessonId && !lessonIds.has(e.lessonId)).modify((e) => void delete e.lessonId)
      await db.files.filter((f) => !!f.lessonId && !lessonIds.has(f.lessonId)).modify((f) => void delete f.lessonId)
    }),
  )

  return result
}

/** JSON turns dates into strings; FSRS needs real Dates back. */
function reviveCard(c: Card): Card {
  const date = (v: unknown) => (v == null ? null : new Date(v as string))
  const fsrs = { ...c.fsrs, dueAt: date(c.fsrs.dueAt)!, lastReviewAt: date(c.fsrs.lastReviewAt) }
  return { ...c, fsrs, due: fsrs.dueAt.getTime() }
}

/** Save a backup: the iPhone share sheet (to Files / iCloud Drive) when available, else a download. */
export async function saveBackupFile(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const data = await exportBackup()
  const name = `espanol-backup-${data.exportedAt.slice(0, 10)}.json`
  const how = await shareOrDownload(new File([JSON.stringify(data)], name, { type: 'application/json' }), 'Español for Dummies backup')
  if (how !== 'cancelled') setPrefs({ lastBackupAt: Date.now(), backupSnoozedUntil: 0 })
  return how
}
