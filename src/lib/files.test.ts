import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportBackup, importBackup, parseBackup } from './backup'
import { db, type LessonFile } from './db'
import { addFiles, deleteFile, fileKind, fileTitle, formatSize, lessonFiles, moveFile, renameFile, restoreFile } from './files'
import { createLesson, deleteLesson, restoreLesson } from './lessons'
import { logPractice } from './practiceLog'
import { makeZip } from '../test/makeZip'

// Note: the test database turns stored Blobs into plain objects, so these tests check records, not file contents.

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
async function wordFile(name: string, text: string): Promise<File> {
  const buf = await makeZip(
    {
      'word/document.xml': `<w:document ${W}><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
    },
    true,
  )
  return new File([buf], name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}

describe('file kinds', () => {
  it('knows Word, PDF, slides, sheets, text, pictures and recordings', () => {
    expect(fileKind('Ser y estar.docx')).toBe('word')
    expect(fileKind('deberes.PDF')).toBe('pdf')
    expect(fileKind('scan', 'application/pdf')).toBe('pdf')
    expect(fileKind('clase.pptx')).toBe('slides')
    expect(fileKind('vocab.xlsx')).toBe('sheet')
    expect(fileKind('notas.txt')).toBe('text')
    expect(fileKind('pizarra.HEIC')).toBe('image')
    expect(fileKind('clase.m4a')).toBe('audio')
    expect(fileKind('viejo.doc')).toBe('other')
    expect(fileTitle({ name: 'Ser y estar.docx' })).toBe('Ser y estar')
    expect(formatSize(900)).toBe('900 B')
    expect(formatSize(2048)).toBe('2 KB')
    expect(formatSize(3.5 * 1024 * 1024)).toBe('3.5 MB')
  })
})

describe('lesson files', () => {
  it('adds files with their text; pictures go to the lesson photos; big files are refused', async () => {
    const id = await createLesson('Lección 5')
    const big = new File(['x'], 'enorme.pdf', { type: 'application/pdf' })
    Object.defineProperty(big, 'size', { value: 30 * 1024 * 1024 })
    const r = await addFiles(
      [await wordFile('Ser y estar.docx', 'Soy de Bulgaria. Estoy en Madrid.'), new File(['hola\nadiós'], 'notas.txt', { type: 'text/plain' }), new File(['p'], 'pizarra.png', { type: 'image/png' }), big],
      id,
    )
    expect(r.tooBig).toEqual(['enorme.pdf'])
    expect(r.photos).toBe(1)
    expect(await db.photos.where('lessonId').equals(id).count()).toBe(1)
    const files = await lessonFiles(id)
    expect(files.map((f) => [f.name, f.kind, f.text])).toEqual([
      ['Ser y estar.docx', 'word', 'Soy de Bulgaria. Estoy en Madrid.'],
      ['notas.txt', 'text', 'hola\nadiós'],
    ])
  })

  it('keeps pictures as files in the library (no lesson) and damaged files without text', async () => {
    const r = await addFiles([new File(['p'], 'mapa.png', { type: 'image/png' }), new File(['not a zip'], 'roto.docx')])
    expect(r.files.map((f) => [f.kind, f.lessonId, f.text])).toEqual([
      ['image', undefined, undefined],
      ['word', undefined, undefined],
    ])
  })

  it('deletes with undo, moves to another lesson or the library, renames keeping the extension', async () => {
    const a = await createLesson('A')
    const b = await createLesson('B')
    const [f] = (await addFiles([new File(['x'], 'tema 1.txt')], a)).files
    const gone = await deleteFile(f.id)
    expect(await db.files.count()).toBe(0)
    await restoreFile(gone!)
    expect(await lessonFiles(a)).toHaveLength(1)
    await moveFile(f.id, b)
    expect(await lessonFiles(b)).toHaveLength(1)
    await moveFile(f.id, undefined)
    expect((await db.files.get(f.id))?.lessonId).toBeUndefined()
    await renameFile(f.id, 'Tema 1: ser/estar')
    expect((await db.files.get(f.id))?.name).toBe('Tema 1 ser estar.txt')
  })

  it('deleting a lesson keeps its files in the library; undo puts them back', async () => {
    const id = await createLesson()
    await addFiles([new File(['x'], 'a.txt'), new File(['y'], 'b.txt')], id)
    const undo = await deleteLesson(id)
    expect(await db.files.count()).toBe(2)
    expect(await lessonFiles(id)).toHaveLength(0)
    await restoreLesson(undo!)
    expect(await lessonFiles(id)).toHaveLength(2)
  })
})

describe('backups with files and practice answers', () => {
  it('exports and imports files (with their lesson) and practice answers, never twice', async () => {
    const id = await createLesson('Lección 7')
    await logPractice('ex:ser-estar', true)
    // The export reads real files (the test database would hand back plain objects).
    const real: LessonFile[] = [
      { id: 'a', lessonId: id, name: 'vocab.txt', type: 'text/plain', size: 20, blob: new Blob(['vocabulario: la casa'], { type: 'text/plain' }), kind: 'text', text: 'vocabulario: la casa', createdAt: 1 },
      { id: 'b', name: 'reglas.txt', type: 'text/plain', size: 10, blob: new Blob(['gramática'], { type: 'text/plain' }), kind: 'text', text: 'gramática', createdAt: 2 },
    ]
    const spy = vi.spyOn(db.files, 'toArray').mockResolvedValue(real as never)
    const backup = await exportBackup()
    spy.mockRestore()
    expect(backup.version).toBe(4)
    expect(backup.files?.map((f) => [f.name, f.lessonId, f.data.startsWith('data:text/plain;base64,')])).toEqual([
      ['vocab.txt', id, true],
      ['reglas.txt', undefined, true],
    ])
    const json = JSON.stringify(backup)

    await db.delete()
    await db.open()
    const r = await importBackup(parseBackup(json))
    expect(r.files).toBe(2)
    expect(r.lessons).toBe(1)
    const files = await db.files.orderBy('createdAt').toArray()
    expect(files.map((f) => [f.name, f.lessonId === id, f.text, f.size])).toEqual([
      ['vocab.txt', true, 'vocabulario: la casa', 20],
      ['reglas.txt', false, 'gramática', 10],
    ])
    expect(await db.practiceLogs.count()).toBe(1)

    const again = await importBackup(parseBackup(json))
    expect(again.files).toBe(0)
    expect(await db.practiceLogs.count()).toBe(1)
  })

  it('reads the text again when a backup has none, and puts files without their lesson in the library', async () => {
    const backup = parseBackup(
      JSON.stringify({
        format: 'espanol-for-dummies',
        version: 4,
        kind: 'backup',
        exportedAt: new Date().toISOString(),
        entries: [],
        lessons: [],
        grammarSheets: [],
        files: [{ id: 'f1', lessonId: 'missing', name: 'notas.txt', type: 'text/plain', kind: 'text', createdAt: 1, data: `data:text/plain;base64,${btoa('hola')}` }],
      }),
    )
    await importBackup(backup)
    const f = await db.files.get('f1')
    expect(f?.text).toBe('hola')
    expect(f?.lessonId).toBeUndefined()
  })
})
