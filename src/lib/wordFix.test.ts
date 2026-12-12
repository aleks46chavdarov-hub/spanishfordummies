import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { db, type Entry } from './db'
import { fixWordDetails } from './wordFix'

const word = (spanish: string, patch: Partial<Entry> = {}): Entry => ({
  id: spanish,
  spanish,
  spanishFolded: spanish,
  type: 'noun',
  tags: [],
  source: 'typed',
  createdAt: 1,
  updatedAt: 1,
  archived: false,
  ...patch,
})

describe('fixWordDetails', () => {
  it('turns verbs saved as nouns into verbs', () => {
    const e = word('escuchar', { bg: 'слушам' })
    expect(fixWordDetails(e)).toBe(true)
    expect(e).toMatchObject({ type: 'verb', bg: 'слушам' })
  })

  it('moves a typed article into the gender', () => {
    const e = word('la casa')
    expect(fixWordDetails(e)).toBe(true)
    expect(e).toMatchObject({ spanish: 'casa', spanishFolded: 'casa', gender: 'f' })
  })

  it('adds a gender only when it is certain', () => {
    const sure = word('canción')
    expect(fixWordDetails(sure)).toBe(true)
    expect(sure.gender).toBe('f')
    const unsure = word('hotel')
    expect(fixWordDetails(unsure)).toBe(false)
    expect(unsure.gender).toBeUndefined()
  })

  it('reclassifies pasted words saved as "other"', () => {
    const e = word('vivir', { type: 'other', source: 'paste' })
    expect(fixWordDetails(e)).toBe(true)
    expect(e.type).toBe('verb')
    const pero = word('pero', { type: 'other', source: 'paste' })
    expect(fixWordDetails(pero)).toBe(false)
  })

  it('leaves the starter pack and words with a gender alone', () => {
    expect(fixWordDetails(word('escuchar', { source: 'import' }))).toBe(false)
    expect(fixWordDetails(word('mar', { gender: 'm' }))).toBe(false)
  })
})

describe('database version 3', () => {
  it('repairs words saved by an older version of the app', async () => {
    await db.delete()
    db.close()
    const old = new Dexie('espanol-for-dummies')
    old.version(1).stores({
      entries: 'id, spanishFolded, type, lessonId, createdAt, *tags',
      cards: 'id, entryId, [lang+direction], due',
      reviewLogs: 'id, cardId, reviewedAt',
      lessons: 'id, date',
      photos: 'id, lessonId',
    })
    old.version(2).stores({ grammarSheets: 'id, order' })
    await old.open()
    await old.table('entries').bulkAdd([word('escuchar', { bg: 'слушам' }), word('vivir'), word('la mesa'), word('mar', { gender: 'm' })])
    old.close()

    await db.open()
    const rows = await db.entries.toArray()
    const by = Object.fromEntries(rows.map((r) => [r.id, r]))
    expect(by.escuchar).toMatchObject({ type: 'verb', bg: 'слушам' })
    expect(by.vivir.type).toBe('verb')
    expect(by['la mesa']).toMatchObject({ spanish: 'mesa', gender: 'f' })
    expect(by.mar).toMatchObject({ type: 'noun', gender: 'm' })
  })
})
