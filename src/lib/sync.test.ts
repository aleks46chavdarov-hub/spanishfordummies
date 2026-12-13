import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, importBackup, parseBackup, type BackupFile } from './backup'
import { db, type Card, type Entry, type Lesson } from './db'
import { addEntry, deleteEntry, emptyDraft, restoreEntry, updateEntry } from './entries'
import { deleteFile, renameFile, restoreFile } from './files'
import { describeChanges } from './importFile'
import { createLesson, deleteLesson, restoreLesson, updateLesson } from './lessons'
import { deletePhoto } from './photos'
import { logPractice } from './practiceLog'
import { cardId, ensureCards, Grade, rateCard, undoRating } from './review'

// Two devices share one notebook by sending a file (see Sync page). The test database plays both devices in turn:
// "another device" is a fresh database that imported the first device's file.

const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=='
const T = new Date('2026-12-13T10:00:00').getTime()
const MIN = 60_000

beforeEach(async () => {
  await db.delete()
  await db.open()
})

/** The notebook as the other device receives it (through JSON, like the real file). */
async function send(): Promise<BackupFile> {
  return parseBackup(JSON.stringify(await exportBackup()))
}

/** Become a new device that got this file. */
async function otherDevice(file: BackupFile) {
  await db.delete()
  await db.open()
  await importBackup(file)
}

const file = (over: Partial<BackupFile>): BackupFile => ({
  format: 'espanol-for-dummies',
  version: 5,
  kind: 'backup',
  exportedAt: new Date(T).toISOString(),
  device: { id: 'other', name: 'iPhone' },
  entries: [],
  lessons: [],
  grammarSheets: [],
  ...over,
})

const word = (over: Partial<Entry>): Entry => ({
  id: 'w1',
  spanish: 'gato',
  spanishFolded: 'gato',
  bg: 'котка',
  type: 'noun',
  gender: 'm',
  tags: [],
  source: 'typed',
  createdAt: T,
  updatedAt: T,
  archived: false,
  ...over,
})

const lesson = (over: Partial<Lesson> = {}): Lesson => ({
  id: 'L1',
  date: '2026-12-10',
  title: 'Lección 1',
  notes: '',
  photoIds: [],
  createdAt: T,
  updatedAt: T,
  ...over,
})

describe('changes get a time automatically', () => {
  it('stamps lessons, cards and files when they change, and keeps a time that was set on purpose', async () => {
    const id = await createLesson('Lección 1')
    const first = (await db.lessons.get(id))!.updatedAt!
    expect(first).toBeGreaterThan(0)
    await db.lessons.update(id, { updatedAt: 5 })
    await updateLesson(id, { notes: 'ser y estar' })
    expect((await db.lessons.get(id))!.updatedAt).toBeGreaterThanOrEqual(first)

    await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща' })
    await ensureCards(T)
    const card = (await db.cards.toArray())[0]
    expect(card.updatedAt).toBeGreaterThan(0)
    // A review's time is the card's change time.
    await rateCard(card, Grade.Good, 'flip', 1000, T + MIN)
    expect((await db.cards.get(card.id))!.updatedAt).toBe(T + MIN)
    await db.cards.update(card.id, { suspended: true })
    expect((await db.cards.get(card.id))!.updatedAt).toBeGreaterThan(T + MIN)

    await db.files.add({ id: 'f', name: 'a.txt', type: 'text/plain', size: 1, blob: new Blob(['a']), kind: 'text', createdAt: 1, updatedAt: 1 })
    await renameFile('f', 'b')
    expect((await db.files.get('f'))!.updatedAt).toBeGreaterThan(1)
  })
})

describe('deleted things are remembered', () => {
  it('for words, lessons, photos, files and undone ratings, and forgotten again on Undo', async () => {
    const w = await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща' })
    const gone = await deleteEntry(w)
    expect(await db.deletions.get(`entries:${w}`)).toBeTruthy()
    await restoreEntry(gone!)
    expect(await db.deletions.count()).toBe(0)
    expect((await db.entries.get(w))!.updatedAt).toBeGreaterThanOrEqual(gone!.updatedAt)

    const L = await createLesson('Lección 2')
    await db.photos.add({ id: 'P1', lessonId: L, createdAt: 1, blob: new Blob(['x']) })
    const deleted = await deleteLesson(L)
    expect((await db.deletions.toArray()).map((d) => d.id).sort()).toEqual([`lessons:${L}`, 'photos:P1'])
    await restoreLesson(deleted!)
    expect(await db.deletions.count()).toBe(0)

    await deletePhoto('P1')
    expect(await db.deletions.get('photos:P1')).toBeTruthy()

    await db.files.add({ id: 'f', name: 'a.txt', type: 'text/plain', size: 1, blob: new Blob(['a']), kind: 'text', createdAt: 1 })
    const f = await deleteFile('f')
    expect(await db.deletions.get('files:f')).toBeTruthy()
    await restoreFile(f!)
    expect(await db.deletions.get('files:f')).toBeUndefined()

    await ensureCards(T)
    const card = (await db.cards.toArray())[0]
    const rated = await rateCard(card, Grade.Good, 'flip', 1000, T)
    await undoRating(rated)
    expect(await db.deletions.get(`reviewLogs:${rated.logId}`)).toBeTruthy()
  })
})

describe('phone and computer', () => {
  it('a new device gets the whole notebook: words, lessons, progress and practice', async () => {
    const L = await createLesson('Lección 1')
    await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща', lessonId: L })
    await addEntry({ ...emptyDraft(), spanish: 'perro', bg: 'куче', en: 'dog' })
    await ensureCards(T)
    await rateCard((await db.cards.toArray())[0], Grade.Good, 'flip', 1000, T)
    await logPractice('ex:ser-estar', true)
    const phone = await send()
    expect(phone.device?.id).toBeTruthy()

    await db.delete()
    await db.open()
    const r = await importBackup(phone)
    expect(r).toMatchObject({ words: 2, lessons: 1, cards: 6, reviews: 1, practice: 1, deleted: 0 })
    expect((await db.entries.where('lessonId').equals(L).count())).toBe(1)
    // Nothing new the second time.
    expect(describeChanges(await importBackup(phone))).toBe('')
  })

  it('the newest edit wins; an older file never overwrites a newer edit', async () => {
    await db.entries.add(word({ updatedAt: T }))
    const r = await importBackup(file({ entries: [word({ bg: 'котенце', updatedAt: T + MIN })] }))
    expect(r.changed).toBe(1)
    expect((await db.entries.get('w1'))!.bg).toBe('котенце')

    const old = await importBackup(file({ entries: [word({ bg: 'стара', updatedAt: T - MIN })] }))
    expect(old.changed).toBe(0)
    expect((await db.entries.get('w1'))!.bg).toBe('котенце')
  })

  it('an edit on one device reaches the other through the files', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща' })
    const phone = await send()
    await otherDevice(phone)
    await updateEntry(id, { ...emptyDraft(), spanish: 'casa', bg: 'къща, дом', type: 'noun', gender: 'f' })
    const computer = await send()

    await otherDevice(phone) // back on the phone, as it was
    const r = await importBackup(computer)
    expect(r.changed).toBe(1)
    expect((await db.entries.get(id))!.bg).toBe('къща, дом')
  })

  it('a word deleted on one device is deleted on the other, and an older file does not bring it back', async () => {
    const id = await addEntry({ ...emptyDraft(), spanish: 'casa', bg: 'къща' })
    const phone = await send()
    await otherDevice(phone)
    await deleteEntry(id)
    const computer = await send()

    await otherDevice(phone)
    const r = await importBackup(computer)
    expect(r.deleted).toBe(1)
    expect(await db.entries.get(id)).toBeUndefined()
    // The old phone file still has the word: it stays deleted.
    await importBackup(phone)
    expect(await db.entries.get(id)).toBeUndefined()
  })

  it('a word changed after it was deleted elsewhere stays (the newest change wins)', async () => {
    await db.entries.add(word({ updatedAt: T + 10 * MIN }))
    const r = await importBackup(file({ deletions: [{ id: 'entries:w1', table: 'entries', key: 'w1', at: T + MIN }] }))
    expect(r.deleted).toBe(0)
    expect(await db.entries.get('w1')).toBeTruthy()

    // …and the device that deleted it gets it back from the newer edit.
    await db.delete()
    await db.open()
    await db.deletions.add({ id: 'entries:w1', table: 'entries', key: 'w1', at: T + MIN })
    expect((await importBackup(file({ entries: [word({ updatedAt: T + 10 * MIN })] }))).words).toBe(1)
    expect((await importBackup(file({ entries: [word({ updatedAt: T })] }))).words).toBe(0)
  })

  it('keeps the reviews from both devices, and the newest progress for each card', async () => {
    await db.entries.add(word({}))
    await ensureCards(T)
    const id = cardId('w1', 'bg', 'from-es')
    const mine = await rateCard((await db.cards.get(id))!, Grade.Good, 'flip', 1000, T + MIN)
    const theirs: Card = { ...mine.card, fsrs: { ...mine.card.fsrs, reps: 5, state: 2 }, updatedAt: T + 60 * MIN }
    const r = await importBackup(
      file({
        entries: [word({})],
        cards: [JSON.parse(JSON.stringify(theirs))],
        reviewLogs: [{ id: 'theirs', cardId: id, entryId: 'w1', rating: 3, reviewedAt: T + 60 * MIN, elapsedMs: 900, mode: 'type' }],
      }),
    )
    expect(r).toMatchObject({ cards: 1, reviews: 1 })
    const card = (await db.cards.get(id))!
    expect(card.fsrs.reps).toBe(5)
    expect(card.fsrs.dueAt).toBeInstanceOf(Date)
    expect(await db.reviewLogs.count()).toBe(2)

    // An older copy of the card doesn't undo that progress.
    const older = await importBackup(file({ entries: [word({})], cards: [JSON.parse(JSON.stringify({ ...theirs, fsrs: { ...theirs.fsrs, reps: 1 }, updatedAt: T }))] }))
    expect(older.cards).toBe(0)
    expect((await db.cards.get(id))!.fsrs.reps).toBe(5)
  })

  it('keeps the same word once when it was typed on both devices, but keeps two different words spelled alike', async () => {
    await db.entries.add(word({ id: 'mine' }))
    const r = await importBackup(file({ entries: [word({ id: 'theirs', bg: 'котарак' })] }))
    expect(r).toMatchObject({ words: 0, skipped: 1 })
    expect(await db.entries.count()).toBe(1)

    // banco (bank) came from the phone earlier; the phone now also has banco (bench): both are kept.
    await db.entries.add(word({ id: 'b1', spanish: 'banco', spanishFolded: 'banco', bg: 'банка' }))
    const both = await importBackup(
      file({
        entries: [word({ id: 'b1', spanish: 'banco', bg: 'банка' }), word({ id: 'b2', spanish: 'banco', bg: 'пейка' })],
      }),
    )
    expect(both.words).toBe(1)
    expect((await db.entries.where('spanishFolded').equals('banco').toArray()).map((e) => e.bg).sort()).toEqual(['банка', 'пейка'])
  })

  it('a starter pack never overwrites your edits', async () => {
    await db.entries.add(word({ id: 'sp-gato', bg: 'моят превод', updatedAt: T }))
    const pack = file({ kind: 'starter-pack', version: 1, entries: [{ id: 'sp-gato', spanish: 'gato', type: 'noun', bg: 'котка' }] })
    expect((await importBackup(pack)).changed).toBe(0)
    expect((await db.entries.get('sp-gato'))!.bg).toBe('моят превод')
  })

  it('a lesson keeps the photos added on both devices', async () => {
    await db.lessons.add(lesson({ photoIds: ['P1'] }))
    await db.photos.add({ id: 'P1', lessonId: 'L1', createdAt: T + 1, blob: new Blob(['x']) })
    const r = await importBackup(
      file({
        lessons: [lesson({ photoIds: ['P2'], notes: 'nuevas notas', updatedAt: T + MIN })],
        photos: [{ id: 'P2', lessonId: 'L1', createdAt: T + 2, data: JPEG }],
      }),
    )
    expect(r).toMatchObject({ lessonsChanged: 1, photos: 1 })
    const L = (await db.lessons.get('L1'))!
    expect(L.notes).toBe('nuevas notas')
    expect(L.photoIds).toEqual(['P1', 'P2'])
  })

  it('a lesson deleted on the other device: its photos go, its words stay in the notebook', async () => {
    await db.lessons.add(lesson())
    await db.photos.add({ id: 'P1', lessonId: 'L1', createdAt: T + 1, blob: new Blob(['x']) })
    await db.entries.add(word({ lessonId: 'L1' }))
    const r = await importBackup(
      file({
        deletions: [
          { id: 'lessons:L1', table: 'lessons', key: 'L1', at: T + MIN },
          { id: 'photos:P1', table: 'photos', key: 'P1', at: T + MIN },
        ],
      }),
    )
    expect(r.deleted).toBe(2)
    expect(await db.lessons.count()).toBe(0)
    expect(await db.photos.count()).toBe(0)
    const w = (await db.entries.get('w1'))!
    expect(w.lessonId).toBeUndefined()
    // The deletion is remembered here too, so this device passes it on.
    expect(await db.deletions.count()).toBe(2)
  })

  it('a renamed file takes the newest name; a deleted file goes', async () => {
    await db.files.add({ id: 'f', name: 'notas.txt', type: 'text/plain', size: 4, blob: new Blob(['hola']), kind: 'text', text: 'hola', createdAt: T, updatedAt: T })
    const data = `data:text/plain;base64,${btoa('hola')}`
    const r = await importBackup(file({ files: [{ id: 'f', name: 'Ser y estar.txt', type: 'text/plain', kind: 'text', createdAt: T, updatedAt: T + MIN, data, text: 'hola' }] }))
    expect(r.filesChanged).toBe(1)
    expect((await db.files.get('f'))!.name).toBe('Ser y estar.txt')
    const gone = await importBackup(file({ deletions: [{ id: 'files:f', table: 'files', key: 'f', at: T + 2 * MIN }] }))
    expect(gone.deleted).toBe(1)
    expect(await db.files.count()).toBe(0)
  })

  it('ignores damaged parts of a file instead of failing', async () => {
    const broken = file({
      entries: [word({}), word({})], // the same word twice
      deletions: [{ id: 'x', table: 'nope' as never, key: 'k', at: 1 }, null as never],
      reviewLogs: [{ id: 'r', cardId: 'c', rating: 3, reviewedAt: T, elapsedMs: 1, mode: 'flip' }, { id: 'r', cardId: 'c', rating: 3, reviewedAt: T, elapsedMs: 1, mode: 'flip' }],
    })
    const r = await importBackup(broken)
    expect(r).toMatchObject({ words: 1, reviews: 1, deleted: 0 })
  })

  it('says what changed in plain words', () => {
    const none = { words: 0, changed: 0, skipped: 0, lessons: 0, lessonsChanged: 0, sheets: 0, cards: 0, reviews: 0, practice: 0, photos: 0, files: 0, filesChanged: 0, deleted: 0 }
    expect(describeChanges({ ...none, words: 12, changed: 1, reviews: 40, lessons: 1, deleted: 2 })).toBe(
      '12 new words, 1 word updated, 40 reviews, 1 new lesson, 2 deleted',
    )
  })
})
