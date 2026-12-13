/**
 * Files kept with your lessons (Word, PDF, PowerPoint, Excel, text, voice memos…) or in the grammar library.
 * They stay on the device and go into backups. Word, PowerPoint, Excel and text files also keep their text,
 * so search can find what's inside and "Find words" can pick up the vocabulary.
 */
import { db, forgetDeleted, rememberDeleted, type FileKind, type LessonFile } from './db'
import { addLessonPhotos } from './photos'
import { shareOrDownload } from './share'

/** Bigger files would make backups too heavy for a phone. */
export const MAX_FILE_MB = 25
const MAX_FILE_SIZE = MAX_FILE_MB * 1024 * 1024
/** Stored text is capped (a whole book isn't needed to search a handout). */
const MAX_TEXT = 200_000

const ext = (name: string) => (name.includes('.') ? name.split('.').pop()!.toLowerCase() : '')

const MIME: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
}

export function fileKind(name: string, type = ''): FileKind {
  const e = ext(name)
  if (['docx', 'docm', 'dotx'].includes(e)) return 'word'
  if (e === 'pdf' || type === 'application/pdf') return 'pdf'
  if (['pptx', 'pptm', 'potx'].includes(e)) return 'slides'
  if (['xlsx', 'xlsm'].includes(e)) return 'sheet'
  if (['txt', 'md', 'csv', 'tsv'].includes(e) || type.startsWith('text/')) return 'text'
  if (type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'heic', 'heif', 'gif', 'webp'].includes(e)) return 'image'
  if (type.startsWith('audio/') || ['m4a', 'mp3', 'wav', 'aac', 'ogg'].includes(e)) return 'audio'
  return 'other'
}

export const kindLabels: Record<FileKind, string> = {
  word: 'Word document',
  pdf: 'PDF',
  slides: 'PowerPoint',
  sheet: 'Excel sheet',
  text: 'Text',
  image: 'Picture',
  audio: 'Recording',
  other: 'File',
}

/** Kinds the app can show by itself (the rest open in another app). */
export const readableKinds: FileKind[] = ['word', 'slides', 'sheet', 'text', 'image', 'audio', 'pdf']

/** "Ser y estar.docx" → "Ser y estar". */
export const fileTitle = (f: { name: string }) => f.name.replace(/\.[a-z0-9]{1,5}$/i, '') || f.name

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

/** The text inside a file, when the app can read it (undefined otherwise, or when the file is damaged). */
export async function readFileText(blob: Blob, kind: FileKind): Promise<string | undefined> {
  try {
    let text: string | undefined
    if (kind === 'word') text = (await (await import('./docx')).readDocx(await blob.arrayBuffer())).text
    else if (kind === 'slides') {
      const { readPptx, slidesText } = await import('./pptx')
      text = slidesText(await readPptx(await blob.arrayBuffer()))
    } else if (kind === 'sheet') {
      const { readXlsx } = await import('./fileImport')
      text = (await readXlsx(await blob.arrayBuffer())).map((r) => r.filter(Boolean).join(' | ')).join('\n')
    } else if (kind === 'text') text = await blob.text()
    text = text?.replace(/\r\n?/g, '\n').trim()
    return text ? text.slice(0, MAX_TEXT) : undefined
  } catch {
    return undefined
  }
}

export interface AddResult {
  files: LessonFile[]
  /** Pictures picked for a lesson go to its photos. */
  photos: number
  /** Names of files over the size limit (not added). */
  tooBig: string[]
}

/** Adds files to a lesson (or to the grammar library when there's no lesson). */
export async function addFiles(list: File[], lessonId?: string): Promise<AddResult> {
  const pictures = lessonId ? list.filter((f) => fileKind(f.name, f.type) === 'image' && f.size <= MAX_FILE_SIZE) : []
  const tooBig = list.filter((f) => f.size > MAX_FILE_SIZE).map((f) => f.name)
  const rest = list.filter((f) => !pictures.includes(f) && f.size <= MAX_FILE_SIZE)
  const now = Date.now()
  const files: LessonFile[] = []
  for (const [i, f] of rest.entries()) {
    const kind = fileKind(f.name, f.type)
    const type = f.type || MIME[ext(f.name)] || ''
    // A copy in memory: a picked file can be a temporary one that goes away.
    const blob = new Blob([await f.arrayBuffer()], { type })
    files.push({
      id: crypto.randomUUID(),
      lessonId,
      name: f.name || `File ${i + 1}`,
      type,
      size: blob.size,
      blob,
      kind,
      text: await readFileText(blob, kind),
      createdAt: now + i,
    })
  }
  if (files.length) await db.files.bulkAdd(files)
  if (pictures.length) await addLessonPhotos(lessonId!, pictures)
  return { files, photos: pictures.length, tooBig }
}

/** A lesson's files, oldest first. */
export function lessonFiles(lessonId: string): Promise<LessonFile[]> {
  return db.files.where('lessonId').equals(lessonId).sortBy('createdAt')
}

/** Deletes a file. Returns it, for Undo. */
export async function deleteFile(id: string): Promise<LessonFile | undefined> {
  return db.transaction('rw', db.files, db.deletions, async () => {
    const f = await db.files.get(id)
    if (f) {
      await db.files.delete(id)
      await rememberDeleted('files', [id])
    }
    return f
  })
}

export async function restoreFile(f: LessonFile): Promise<void> {
  await db.transaction('rw', db.files, db.deletions, async () => {
    await db.files.put({ ...f, updatedAt: Date.now() })
    await forgetDeleted('files', [f.id])
  })
}

/** Moves a file to another lesson, or to the grammar library (no lesson). */
export async function moveFile(id: string, lessonId: string | undefined): Promise<void> {
  await db.files.where('id').equals(id).modify((f) => {
    if (lessonId) f.lessonId = lessonId
    else delete f.lessonId
  })
}

export async function renameFile(id: string, title: string): Promise<void> {
  const f = await db.files.get(id)
  const clean = title.replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!f || !clean) return
  const e = ext(f.name)
  await db.files.update(id, { name: e && !clean.toLowerCase().endsWith(`.${e}`) ? `${clean}.${e}` : clean })
}

/** Open the file in another app, save it to Files or send it (the phone's share sheet). */
export function shareFile(f: LessonFile): Promise<'shared' | 'downloaded' | 'cancelled'> {
  return shareOrDownload(new File([f.blob], f.name, { type: f.type || 'application/octet-stream' }), fileTitle(f))
}
