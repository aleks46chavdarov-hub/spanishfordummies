import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { importBackup, type BackupFile } from './backup'
import { db } from './db'
import {
  addEntry,
  articleOf,
  deleteEntry,
  emptyDraft,
  findDuplicates,
  headword,
  matchesQuery,
  patchEntry,
  restoreEntry,
  saveExample,
  spokenForm,
} from './entries'
import { fold } from './text'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('entries', () => {
  it('adds a word, tidying text and tags', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: '  la   casa ', bg: 'къща ', tags: [' Home', 'home', ''] })
    const e = await db.entries.get(id)
    expect(e?.spanish).toBe('la casa')
    expect(e?.bg).toBe('къща')
    expect(e?.tags).toEqual(['home'])
    expect(e?.spanishFolded).toBe('la casa')
  })

  it('finds duplicates ignoring accents', async () => {
    await addEntry({ ...emptyDraft(), spanish: 'mañana', type: 'adverb' })
    expect(await findDuplicates('Manana')).toHaveLength(1)
    expect(await findDuplicates('casa')).toHaveLength(0)
  })

  it('deletes and restores (undo)', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: 'perro' })
    const removed = await deleteEntry(id)
    expect(await db.entries.count()).toBe(0)
    await restoreEntry(removed!)
    expect(await db.entries.count()).toBe(1)
  })

  it('patches a word from the word page and replaces its example', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: 'casa', exampleEs: 'Mi casa.', exampleBg: 'Моята къща.' })
    await patchEntry(id, { bg: ' къща ', gender: 'f' })
    await saveExample(id, { exampleEs: 'La casa es grande.', exampleEn: 'The house is big.', exampleBg: undefined })
    const e = await db.entries.get(id)
    expect(e?.bg).toBe('къща')
    expect(e?.gender).toBe('f')
    expect(e?.exampleEs).toBe('La casa es grande.')
    expect(e?.exampleEn).toBe('The house is big.')
    expect(e?.exampleBg).toBeUndefined()
    expect(e?.spanish).toBe('casa')
  })

  it('searches Spanish, Bulgarian and English without accents', () => {
    const e = { spanishFolded: 'medico', feminine: 'médica', bg: 'лекар', en: 'doctor', tags: ['professions'] } as never
    expect(matchesQuery(e, fold('MÉDICA'))).toBe(true)
    expect(matchesQuery(e, fold('лекар'))).toBe(true)
    expect(matchesQuery(e, 'doc')).toBe(true)
    expect(matchesQuery(e, 'profes')).toBe(true)
    expect(matchesQuery(e, 'casa')).toBe(false)
  })

  it('derives articles and display forms', () => {
    expect(articleOf({ spanish: 'casa', type: 'noun', gender: 'f' })).toBe('la')
    expect(articleOf({ spanish: 'médico', type: 'noun', gender: 'm', feminine: 'médica' })).toBe('el/la')
    expect(articleOf({ spanish: 'padres', type: 'noun', gender: 'm', article: 'los' })).toBe('los')
    expect(articleOf({ spanish: 'ir', type: 'verb' })).toBeUndefined()
    // Feminine, but "el" before a stressed a-: el agua, el aula, el hambre, el águila; not la abuela, la habitación.
    expect(articleOf({ spanish: 'agua', type: 'noun', gender: 'f' })).toBe('el')
    expect(articleOf({ spanish: 'hambre', type: 'noun', gender: 'f' })).toBe('el')
    expect(articleOf({ spanish: 'águila', type: 'noun', gender: 'f' })).toBe('el')
    expect(articleOf({ spanish: 'abuela', type: 'noun', gender: 'f' })).toBe('la')
    expect(articleOf({ spanish: 'habitación', type: 'noun', gender: 'f' })).toBe('la')
    expect(articleOf({ spanish: 'aguas', type: 'noun', gender: 'f', article: 'las' })).toBe('las')
    expect(headword({ spanish: 'médico', feminine: 'médica' })).toBe('médico / médica')
    expect(spokenForm({ spanish: 'casa', type: 'noun', gender: 'f' })).toBe('la casa')
  })
})

describe('import', () => {
  const pack = (entries: BackupFile['entries']): BackupFile => ({
    format: 'espanol-for-dummies',
    version: 1,
    kind: 'starter-pack',
    exportedAt: '2026-12-11',
    entries,
    lessons: [],
    grammarSheets: [{ id: 'g1', order: 1, title: 'Ser y estar', blocks: [], tags: [] }],
  })

  it('imports words and grammar sheets', async () => {
    const r = await importBackup(pack([{ id: 'a', spanish: 'hablar', type: 'verb', bg: 'говоря' }]))
    expect(r).toMatchObject({ words: 1, sheets: 1, skipped: 0 })
    expect((await db.entries.get('a'))?.spanishFolded).toBe('hablar')
  })

  it('never overwrites or duplicates existing words', async () => {
    await addEntry({ ...emptyDraft(), spanish: 'hablar', type: 'verb', bg: 'моят превод' })
    const r = await importBackup(pack([{ id: 'a', spanish: 'hablar', type: 'verb', bg: 'говоря' }]))
    expect(r.skipped).toBe(1)
    const all = await db.entries.toArray()
    expect(all).toHaveLength(1)
    expect(all[0].bg).toBe('моят превод')
  })

  it('is safe to import the same pack twice', async () => {
    const p = pack([{ id: 'a', spanish: 'casa', type: 'noun', gender: 'f' }])
    await importBackup(p)
    const r = await importBackup(p)
    expect(r.words).toBe(0)
    expect(await db.entries.count()).toBe(1)
  })
})
