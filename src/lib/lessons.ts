import { db, forgetDeleted, rememberDeleted, type Entry, type Lesson, type Photo } from './db'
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
  /** Files that moved to the grammar library. */
  fileIds: string[]
}

/**
 * Deletes a lesson and its photos. Its words stay in the notebook and its files move to the grammar library,
 * so nothing you typed or saved is lost. Returns what's needed for Undo.
 */
export async function deleteLesson(id: string): Promise<DeletedLesson | undefined> {
  const deleted = await db.transaction('rw', [db.lessons, db.entries, db.photos, db.files, db.deletions], async () => {
    const lesson = await db.lessons.get(id)
    if (!lesson) return undefined
    const entries = await db.entries.where('lessonId').equals(id).toArray()
    await db.entries.bulkPut(entries.map((e): Entry => ({ ...e, lessonId: undefined })))
    const photos = await db.photos.where('lessonId').equals(id).toArray()
    await db.photos.bulkDelete(photos.map((p) => p.id))
    const fileIds = (await db.files.where('lessonId').equals(id).primaryKeys()) as string[]
    await db.files.where('id').anyOf(fileIds).modify((f) => {
      delete f.lessonId
    })
    await db.lessons.delete(id)
    await rememberDeleted('lessons', [id])
    await rememberDeleted('photos', photos.map((p) => p.id))
    return { lesson, entryIds: entries.map((e) => e.id), photos, fileIds }
  })
  if (deleted) forgetPhotoUrls(deleted.photos.map((p) => p.id))
  return deleted
}

export async function restoreLesson({ lesson, entryIds, photos, fileIds }: DeletedLesson) {
  await db.transaction('rw', [db.lessons, db.entries, db.photos, db.files, db.deletions], async () => {
    await db.lessons.put({ ...lesson, updatedAt: Date.now() })
    await forgetDeleted('lessons', [lesson.id])
    await forgetDeleted('photos', photos.map((p) => p.id))
    await db.entries.where('id').anyOf(entryIds).modify({ lessonId: lesson.id })
    await db.photos.bulkPut(photos)
    await db.files.where('id').anyOf(fileIds).modify({ lessonId: lesson.id })
  })
}

/** "Today", "Yesterday", "3 days ago", "2 weeks ago"… for a lesson date (yyyy-mm-dd). */
export function lessonAgo(iso: string, now = new Date()): string {
  const [y, m, d] = iso.split('-').map(Number)
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, d).getTime()) / 86_400_000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days === -1) return 'Tomorrow'
  if (days < 0) return `In ${-days} days`
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.round(days / 7)} weeks ago`
  return `${Math.round(days / 30)} months ago`
}
