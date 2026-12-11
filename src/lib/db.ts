import Dexie, { type EntityTable } from 'dexie'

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

export interface Card {
  id: string
  entryId: string
  lang: Lang
  direction: 'from-es' | 'to-es'
  /** ts-fsrs card state; typed precisely in Phase 3. */
  fsrs: Record<string, unknown>
  due: number
  suspended: boolean
}

export interface ReviewLog {
  id: string
  cardId: string
  rating: number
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
}

export interface Photo {
  id: string
  blob: Blob
  lessonId?: string
  createdAt: number
}

export const db = new Dexie('espanol-for-dummies') as Dexie & {
  entries: EntityTable<Entry, 'id'>
  cards: EntityTable<Card, 'id'>
  reviewLogs: EntityTable<ReviewLog, 'id'>
  lessons: EntityTable<Lesson, 'id'>
  photos: EntityTable<Photo, 'id'>
  grammarSheets: EntityTable<GrammarSheet, 'id'>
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

/** Ask the browser to keep our data even when the device is low on space. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
