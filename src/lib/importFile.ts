import { importBackup, parseBackup } from './backup'

/** Imports a starter pack or backup file and returns a short summary for the user. Throws with a friendly message. */
export async function importFromFile(file: File): Promise<string> {
  const r = await importBackup(parseBackup(await file.text()))
  const parts = [`${r.words} words`, r.lessons && `${r.lessons} lessons`, r.sheets && `${r.sheets} grammar sheets`]
  return `Imported ${parts.filter(Boolean).join(', ')}.` + (r.skipped ? ` Skipped ${r.skipped} you already had.` : '')
}
