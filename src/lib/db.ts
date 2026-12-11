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
  article?: 'el' | 'la' | 'los' | 'las'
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
}

// Every schema change = a new version with a migration. Never drop user data.
db.version(1).stores({
  entries: 'id, spanishFolded, type, lessonId, createdAt, *tags',
  cards: 'id, entryId, [lang+direction], due',
  reviewLogs: 'id, cardId, reviewedAt',
  lessons: 'id, date',
  photos: 'id, lessonId',
})

/** Ask the browser to keep our data even when the device is low on space. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
