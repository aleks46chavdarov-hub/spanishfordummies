import { db, rememberDeleted, forgetDeleted, type GrammarSheet } from './db'

/** Sheets the learner made from a photo carry this tag (they can be deleted; the starter pack's can't). */
export const MINE = 'mine'

/** A grammar sheet from the text of a photo: the first line is the title, every other line a paragraph. */
export async function sheetFromText(text: string, from: string): Promise<GrammarSheet> {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const first = lines[0] ?? ''
  const title = first && first.length <= 70 ? first : 'Notes from a photo'
  const body = first === title ? lines.slice(1) : lines
  const last = await db.grammarSheets.orderBy('order').last()
  const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date())
  const sheet: GrammarSheet = {
    id: crypto.randomUUID(),
    order: (last?.order ?? 0) + 1,
    title,
    subtitle: `${from} · ${date}`,
    blocks: body.length ? body.map((t) => ({ t: 'p' as const, text: t })) : [{ t: 'p', text: '(No text was read.)' }],
    tags: [MINE],
  }
  await db.grammarSheets.add(sheet)
  return sheet
}

export async function deleteSheet(id: string): Promise<GrammarSheet | undefined> {
  const sheet = await db.grammarSheets.get(id)
  await db.transaction('rw', db.grammarSheets, db.deletions, async () => {
    await db.grammarSheets.delete(id)
    await rememberDeleted('grammarSheets', [id])
  })
  return sheet
}

export async function restoreSheet(sheet: GrammarSheet): Promise<void> {
  await db.transaction('rw', db.grammarSheets, db.deletions, async () => {
    await db.grammarSheets.put(sheet)
    await forgetDeleted('grammarSheets', [sheet.id])
  })
}
