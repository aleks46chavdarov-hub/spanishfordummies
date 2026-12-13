/** Photos kept with a lesson (the board, a handout, your notes). Stored on the device, in the backups too. */
import { db, forgetDeleted, rememberDeleted, type Photo } from './db'
import { shrinkPhoto } from './images'

/** Adds photos to a lesson, scaled down to save space. Returns the new photo ids. */
export async function addLessonPhotos(lessonId: string, files: Blob[]): Promise<string[]> {
  const now = Date.now()
  const photos: Photo[] = []
  for (const [i, file] of files.entries()) {
    const { blob, thumb } = await shrinkPhoto(file)
    photos.push({ id: crypto.randomUUID(), blob, thumb, lessonId, createdAt: now + i })
  }
  await db.transaction('rw', db.photos, db.lessons, async () => {
    await db.photos.bulkAdd(photos)
    const lesson = await db.lessons.get(lessonId)
    if (lesson) await db.lessons.update(lessonId, { photoIds: [...lesson.photoIds, ...photos.map((p) => p.id)] })
  })
  return photos.map((p) => p.id)
}

/** A lesson's photos, oldest first. */
export function lessonPhotos(lessonId: string): Promise<Photo[]> {
  return db.photos.where('lessonId').equals(lessonId).sortBy('createdAt')
}

/** Deletes a photo. Returns it, for Undo. */
export async function deletePhoto(id: string): Promise<Photo | undefined> {
  const photo = await db.transaction('rw', [db.photos, db.lessons, db.deletions], async () => {
    const p = await db.photos.get(id)
    if (!p) return undefined
    await db.photos.delete(id)
    await rememberDeleted('photos', [id])
    const lesson = p.lessonId ? await db.lessons.get(p.lessonId) : undefined
    if (lesson) await db.lessons.update(lesson.id, { photoIds: lesson.photoIds.filter((x) => x !== id) })
    return p
  })
  forgetPhotoUrls([id])
  return photo
}

export async function restorePhoto(photo: Photo): Promise<void> {
  await db.transaction('rw', [db.photos, db.lessons, db.deletions], async () => {
    await db.photos.put(photo)
    await forgetDeleted('photos', [photo.id])
    const lesson = photo.lessonId ? await db.lessons.get(photo.lessonId) : undefined
    if (lesson && !lesson.photoIds.includes(photo.id)) await db.lessons.update(lesson.id, { photoIds: [...lesson.photoIds, photo.id] })
  })
}

// Thumbnails are small: their addresses are kept for the whole visit. Full-size photos get one when opened.
const thumbUrls = new Map<string, string>()

/** Address of a photo's thumbnail (the photo itself when it has none) for an <img>. */
export function thumbUrl(p: Photo): string {
  let url = thumbUrls.get(p.id)
  if (!url) {
    url = URL.createObjectURL(p.thumb ?? p.blob)
    thumbUrls.set(p.id, url)
  }
  return url
}

// Full-size photos are big: their addresses are made when the viewer shows them and let go when it closes.
const fullUrls = new Map<string, string>()

/** Address of the full-size photo for an <img>. Call releasePhotoUrls() when the viewer closes. */
export function photoUrl(p: Photo): string {
  let url = fullUrls.get(p.id)
  if (!url) {
    url = URL.createObjectURL(p.blob)
    fullUrls.set(p.id, url)
  }
  return url
}

export function releasePhotoUrls(): void {
  for (const url of fullUrls.values()) URL.revokeObjectURL(url)
  fullUrls.clear()
}

export function forgetPhotoUrls(ids: string[]): void {
  for (const id of ids) {
    for (const urls of [thumbUrls, fullUrls]) {
      const url = urls.get(id)
      if (url) URL.revokeObjectURL(url)
      urls.delete(id)
    }
  }
}
