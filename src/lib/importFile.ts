import { importBackup, parseBackup, type ImportResult } from './backup'

const n = (count: number, one: string, many = `${one}s`) => (count ? `${count} ${count === 1 ? one : many}` : '')

/** "12 new words, 3 words updated, 40 reviews, 1 new lesson…" ('' when nothing changed). */
export function describeChanges(r: ImportResult): string {
  return [
    n(r.words, 'new word'),
    n(r.changed, 'word updated', 'words updated'),
    n(r.reviews, 'review'),
    n(r.lessons, 'new lesson'),
    n(r.lessonsChanged, 'lesson updated', 'lessons updated'),
    n(r.photos, 'photo'),
    n(r.files, 'file'),
    n(r.filesChanged, 'file renamed or moved', 'files renamed or moved'),
    n(r.sheets, 'grammar sheet'),
    n(r.practice, 'practice answer'),
    r.deleted ? `${r.deleted} deleted` : '',
  ]
    .filter(Boolean)
    .join(', ')
}

/** Imports a starter pack or backup file and returns a short summary for the user. Throws with a friendly message. */
export async function importFromFile(file: File): Promise<string> {
  const r = await importBackup(parseBackup(await file.text()))
  const changes = describeChanges(r)
  return (
    (changes ? `Imported: ${changes}.` : 'Nothing new: your notebook already has everything in this file.') +
    (r.skipped ? ` Skipped ${r.skipped} word${r.skipped === 1 ? '' : 's'} you already had.` : '')
  )
}
