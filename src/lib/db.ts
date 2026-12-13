import Dexie, { type EntityTable, type Table } from 'dexie'
import { fixWordDetails } from './wordFix'

export type WordType = 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase' | 'expression' | 'other'
export type Lang = 'en' | 'bg'

export interface Entry {
  id: string
  spanish: string
  /** Accent-folded copy of `spanish`, for search and duplicate checks. */
  spanishFolded: string
  en?: string
  bg?: string
  type: WordType
  gender?: 'm' | 'f' | 'mf'
  /** Article override for plural-only nouns (los padres). Otherwise derived from gender. */
  article?: 'los' | 'las'
  /** Feminine form for gendered pairs: médico → médica, español → española. */
  feminine?: string
  plural?: string
  exampleEs?: string
  exampleEn?: string
  exampleBg?: string
  notes?: string
  tags: string[]
  lessonId?: string
  source: 'typed' | 'paste' | 'ocr' | 'import'
  createdAt: number
  updatedAt: number
  archived: boolean
}

/** The FSRS-7 memory state of a card, as ts-fsrs v6 produces it. Dates stay Date objects in IndexedDB. */
export interface FsrsCard {
  stability: number
  stabilityFast: number
  difficulty: number
  /** 0 new, 1 learning, 2 review, 3 relearning */
  state: 0 | 1 | 2 | 3
  scheduleStatus: string
  dueAt: Date
  lastReviewAt: Date | null
  cardId: string | number
  reps: number
  lapses: number
  scheduledDays: number
  learningStep?: number
}

/** One flashcard: a word × translation language × direction. Id = `${entryId}|${lang}|${direction}`. */
export interface Card {
  id: string
  entryId: string
  lang: Lang
  /** from-es: see Spanish, recall the translation. to-es: see the translation, recall the Spanish. */
  direction: 'from-es' | 'to-es'
  fsrs: FsrsCard
  /** Copy of fsrs.dueAt as a number, indexed. */
  due: number
  suspended: boolean
  /** When the card last changed (a review, suspended). Set automatically; the newest change wins when devices merge. */
  updatedAt?: number
}

export interface ReviewLog {
  id: string
  cardId: string
  entryId?: string
  /** 1 Again, 2 Hard, 3 Good, 4 Easy */
  rating: number
  /** FSRS state before this review (0 = the card was new). */
  prevState?: number
  reviewedAt: number
  elapsedMs: number
  mode: 'flip' | 'type' | 'choice'
}

export interface Lesson {
  id: string
  /** ISO date, e.g. 2026-12-11 */
  date: string
  title: string
  notes: string
  photoIds: string[]
  createdAt: number
  /** Set automatically on every change; the newest change wins when devices merge. */
  updatedAt?: number
}

/** A block of a grammar sheet. Kept as data so sheets can be imported and rendered anywhere. */
export type GrammarBlock =
  | { t: 'h'; text: string }
  | { t: 'p'; text: string }
  | { t: 'tip'; text: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'ex'; items: string[] }
  | { t: 'trap'; items: string[] }

export interface GrammarSheet {
  id: string
  order: number
  title: string
  subtitle?: string
  blocks: GrammarBlock[]
  tags: string[]
  /** Set automatically on every change (0 or missing for the starter pack's sheets). */
  updatedAt?: number
}

export interface Photo {
  id: string
  /** The photo, scaled to at most 2000 px. */
  blob: Blob
  /** Small copy for lists (360 px). */
  thumb?: Blob
  lessonId?: string
  createdAt: number
}

export type FileKind = 'word' | 'pdf' | 'slides' | 'sheet' | 'text' | 'image' | 'audio' | 'other'

/** A file kept with a lesson (Word, PDF, PowerPoint…), or in the grammar library when it has no lesson. */
export interface LessonFile {
  id: string
  lessonId?: string
  /** The file's name, e.g. "Ser y estar.docx". */
  name: string
  /** MIME type, e.g. application/pdf ('' when unknown). */
  type: string
  size: number
  blob: Blob
  kind: FileKind
  /** The file's text (Word, PowerPoint, Excel and text files), for search and "Find words". */
  text?: string
  createdAt: number
  /** Set automatically on every change (renamed, moved); the newest change wins when devices merge. */
  updatedAt?: number
}

/** One answer in a practice drill (exercises, verbs, numbers). Grammar scores on the Lessons page come from these. */
export interface PracticeLog {
  id: string
  /** What was practised: 'ex:ser-estar', 'ex:verbs', 'verb:stem', 'num:time'… (see practiceLog.ts) */
  topic: string
  right: boolean
  at: number
}

/** The tables that travel between devices (see sync.ts). */
export type SyncedTable = 'entries' | 'cards' | 'reviewLogs' | 'lessons' | 'photos' | 'grammarSheets' | 'files' | 'practiceLogs'

/**
 * Something deleted on this device. It's remembered so that when the notebooks of two devices are merged,
 * the other device deletes it too (instead of bringing it back).
 */
export interface Deletion {
  /** `${table}:${key}` */
  id: string
  table: SyncedTable
  key: string
  at: number
}

export const db = new Dexie('espanol-for-dummies') as Dexie & {
  entries: EntityTable<Entry, 'id'>
  cards: EntityTable<Card, 'id'>
  reviewLogs: EntityTable<ReviewLog, 'id'>
  lessons: EntityTable<Lesson, 'id'>
  photos: EntityTable<Photo, 'id'>
  grammarSheets: EntityTable<GrammarSheet, 'id'>
  files: EntityTable<LessonFile, 'id'>
  practiceLogs: EntityTable<PracticeLog, 'id'>
  deletions: EntityTable<Deletion, 'id'>
}

// Every schema change = a new version with a migration. Never drop user data.
db.version(1).stores({
  entries: 'id, spanishFolded, type, lessonId, createdAt, *tags',
  cards: 'id, entryId, [lang+direction], due',
  reviewLogs: 'id, cardId, reviewedAt',
  lessons: 'id, date',
  photos: 'id, lessonId',
})
db.version(2).stores({
  grammarSheets: 'id, order',
})
// 3: words saved before the app worked out word details get the right kind of word and gender (see wordFix.ts).
db.version(3)
  .stores({})
  .upgrade((tx) =>
    tx
      .table<Entry, string>('entries')
      .toCollection()
      .modify((e) => {
        fixWordDetails(e)
      }),
  )
// 4: lesson files (Word, PDF…) and practice answers.
db.version(4).stores({
  files: 'id, lessonId, createdAt',
  practiceLogs: 'id, topic, at',
})
// 5: deleted things are remembered, so a phone and a computer can share one notebook (sync.ts).
db.version(5).stores({
  deletions: 'id, at',
})

// Every change gets a time, so that when two devices are merged the newest change wins. A write that sets
// updatedAt itself keeps it; a merge keeps the times the records came with.
let merging = 0
function stampChanges<T extends { updatedAt?: number }>(table: Table<T, string>) {
  table.hook('creating', (_key, obj) => {
    if (!merging && obj.updatedAt == null) obj.updatedAt = Date.now()
  })
  table.hook('updating', (mods) => (merging || 'updatedAt' in mods ? undefined : { updatedAt: Date.now() }))
}
stampChanges(db.entries)
stampChanges(db.cards)
stampChanges(db.lessons)
stampChanges(db.grammarSheets)
stampChanges(db.files)

/** Runs a merge of another device's notebook: records keep the times they came with. */
export async function asMerge<T>(run: () => Promise<T>): Promise<T> {
  merging++
  try {
    return await run()
  } finally {
    merging--
  }
}

export const deletionId = (table: SyncedTable, key: string) => `${table}:${key}`

/** Remembers deleted things (call it inside the delete's transaction, with db.deletions in it). */
export function rememberDeleted(table: SyncedTable, keys: string[], at = Date.now()): Promise<unknown> {
  return db.deletions.bulkPut(keys.map((key) => ({ id: deletionId(table, key), table, key, at })))
}

/** Undo of a delete: the thing is back, so the other device mustn't delete it. */
export function forgetDeleted(table: SyncedTable, keys: string[]): Promise<void> {
  return db.deletions.bulkDelete(keys.map((key) => deletionId(table, key)))
}

/** Ask the browser to keep our data even when the device is low on space. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
