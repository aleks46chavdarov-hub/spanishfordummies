import { db, type Entry, type Lesson, type Photo } from './db'
import { forgetPhotoUrls } from './photos'

export function todayIso(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function lessonDateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(y, m - 1, d),
  )
}

export async function createLesson(title?: string): Promise<string> {
  const id = crypto.randomUUID()
  const date = todayIso()
  await db.lessons.add({
    id,
    date,
    title: title ?? `Lesson · ${lessonDateLabel(date)}`,
    notes: '',
    photoIds: [],
    createdAt: Date.now(),
  })
  return id
}

export async function updateLesson(id: string, patch: Partial<Pick<Lesson, 'title' | 'date' | 'notes'>>) {
  await db.lessons.update(id, patch)
}

export interface DeletedLesson {
  lesson: Lesson
  entryIds: string[]
  photos: Photo[]
}

/** Deletes a lesson and its photos (its words stay in the notebook). Returns what's needed for Undo. */
export async function deleteLesson(id: string): Promise<DeletedLesson | undefined> {
  const deleted = await db.transaction('rw', db.lessons, db.entries, db.photos, async () => {
    const lesson = await db.lessons.get(id)
    if (!lesson) return undefined
    const entries = await db.entries.where('lessonId').equals(id).toArray()
    await db.entries.bulkPut(entries.map((e): Entry => ({ ...e, lessonId: undefined })))
    const photos = await db.photos.where('lessonId').equals(id).toArray()
    await db.photos.bulkDelete(photos.map((p) => p.id))
    await db.lessons.delete(id)
    return { lesson, entryIds: entries.map((e) => e.id), photos }
  })
  if (deleted) forgetPhotoUrls(deleted.photos.map((p) => p.id))
  return deleted
}

export async function restoreLesson({ lesson, entryIds, photos }: DeletedLesson) {
  await db.transaction('rw', db.lessons, db.entries, db.photos, async () => {
    await db.lessons.put(lesson)
    await db.entries.where('id').anyOf(entryIds).modify({ lessonId: lesson.id })
    await db.photos.bulkPut(photos)
  })
}
