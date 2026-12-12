import { beforeEach, describe, expect, it } from 'vitest'
import { importBackup, parseBackup, type BackupFile } from './backup'
import { db } from './db'
import { blobToDataUrl, dataUrlToBlob } from './images'
import { createLesson, deleteLesson, restoreLesson } from './lessons'
import { addLessonPhotos, deletePhoto, lessonPhotos, restorePhoto } from './photos'

// Note: the test database turns stored Blobs into plain objects, so these tests check records, not pictures.
// The real pictures are checked in the browser (Playwright).

const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=='

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('photos as text (backups)', () => {
  it('round-trips a picture through a data URL', async () => {
    const blob = dataUrlToBlob(JPEG)
    expect(blob.type).toBe('image/jpeg')
    expect(blob.size).toBe(13)
    expect(await blobToDataUrl(blob)).toBe(JPEG)
  })

  it('refuses text that is not a picture', () => {
    expect(() => dataUrlToBlob('hello')).toThrow()
  })
})

describe('lesson photos', () => {
  it('adds photos to a lesson and keeps the order', async () => {
    const id = await createLesson('Lección 3')
    const ids = await addLessonPhotos(id, [new Blob(['a'], { type: 'image/png' }), new Blob(['b'], { type: 'image/png' })])
    expect((await lessonPhotos(id)).map((p) => p.id)).toEqual(ids)
    expect((await db.lessons.get(id))?.photoIds).toEqual(ids)
  })

  it('deletes a photo and brings it back with undo', async () => {
    const id = await createLesson()
    const [a, b] = await addLessonPhotos(id, [new Blob(['a']), new Blob(['b'])])
    const gone = await deletePhoto(a)
    expect((await db.lessons.get(id))?.photoIds).toEqual([b])
    await restorePhoto(gone!)
    expect((await lessonPhotos(id)).map((p) => p.id)).toEqual([a, b])
    expect((await db.lessons.get(id))?.photoIds).toEqual([b, a])
  })

  it('deleting a lesson takes its photos along, undo restores them', async () => {
    const id = await createLesson()
    await addLessonPhotos(id, [new Blob(['a'])])
    const undo = await deleteLesson(id)
    expect(await db.photos.count()).toBe(0)
    await restoreLesson(undo!)
    expect(await lessonPhotos(id)).toHaveLength(1)
  })
})

describe('backups with photos', () => {
  const file = (over: Partial<BackupFile> = {}): BackupFile => ({
    format: 'espanol-for-dummies',
    version: 3,
    kind: 'backup',
    exportedAt: '2026-12-12T10:00:00.000Z',
    entries: [],
    lessons: [{ id: 'L1', date: '2026-12-10', title: 'Lección 1', notes: '', photoIds: ['P1', 'P-missing'], createdAt: 1 }],
    grammarSheets: [],
    photos: [
      { id: 'P1', lessonId: 'L1', createdAt: 5, data: JPEG, thumb: JPEG },
      { id: 'P2', lessonId: 'nowhere', createdAt: 6, data: JPEG },
      { id: 'P3', lessonId: 'L1', createdAt: 7, data: 'broken' },
    ],
    ...over,
  })

  it('imports photos of known lessons and skips the rest', async () => {
    const r = await importBackup(parseBackup(JSON.stringify(file())))
    expect(r.photos).toBe(1)
    expect((await lessonPhotos('L1')).map((p) => p.id)).toEqual(['P1'])
    // The lesson no longer lists a photo that wasn't in the file.
    expect((await db.lessons.get('L1'))?.photoIds).toEqual(['P1'])
  })

  it('never replaces a photo you already have, but adds new ones to your lesson', async () => {
    await importBackup(file())
    const again = await importBackup(
      file({ photos: [{ id: 'P1', lessonId: 'L1', createdAt: 5, data: JPEG }, { id: 'P4', lessonId: 'L1', createdAt: 9, data: JPEG }] }),
    )
    expect(again.photos).toBe(1)
    expect((await db.lessons.get('L1'))?.photoIds).toEqual(['P1', 'P4'])
  })

  it('reads older backups without photos', async () => {
    const r = await importBackup(parseBackup(JSON.stringify({ ...file(), version: 2, photos: undefined })))
    expect(r.photos).toBe(0)
    expect((await db.lessons.get('L1'))?.photoIds).toEqual([])
  })
})
