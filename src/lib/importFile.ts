import { importBackup, parseBackup } from './backup'

/** Imports a starter pack or backup file and returns a short summary for the user. Throws with a friendly message. */
export async function importFromFile(file: File): Promise<string> {
  const r = await importBackup(parseBackup(await file.text()))
  const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`
  const parts = [
    n(r.words, 'word'),
    r.lessons && n(r.lessons, 'lesson'),
    r.photos && n(r.photos, 'photo'),
    r.files && n(r.files, 'file'),
    r.sheets && n(r.sheets, 'grammar sheet'),
  ]
  return `Imported ${parts.filter(Boolean).join(', ')}.` + (r.skipped ? ` Skipped ${r.skipped} you already had.` : '')
}
