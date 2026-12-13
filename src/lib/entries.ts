import { db, forgetDeleted, rememberDeleted, type Entry, type WordType } from './db'
import { STRESSED_A } from './lexicon'
import { fold, tidy } from './text'

/** What the form edits. The rest of an Entry is managed here. */
export type EntryDraft = Pick<
  Entry,
  | 'spanish'
  | 'en'
  | 'bg'
  | 'type'
  | 'gender'
  | 'article'
  | 'feminine'
  | 'plural'
  | 'exampleEs'
  | 'exampleEn'
  | 'exampleBg'
  | 'notes'
  | 'tags'
  | 'lessonId'
>

export const emptyDraft = (lessonId?: string): EntryDraft => ({
  spanish: '',
  type: 'noun',
  tags: [],
  lessonId,
})

export const typeLabels: Record<WordType, string> = {
  noun: 'Noun',
  verb: 'Verb',
  adjective: 'Adjective',
  adverb: 'Adverb',
  phrase: 'Phrase',
  expression: 'Expression',
  other: 'Other',
}

function clean(d: EntryDraft): EntryDraft {
  const isNoun = d.type === 'noun'
  return {
    spanish: tidy(d.spanish) ?? '',
    en: tidy(d.en),
    bg: tidy(d.bg),
    type: d.type,
    gender: isNoun ? d.gender : undefined,
    article: isNoun ? d.article : undefined,
    feminine: isNoun || d.type === 'adjective' ? tidy(d.feminine) : undefined,
    plural: tidy(d.plural),
    exampleEs: tidy(d.exampleEs),
    exampleEn: tidy(d.exampleEn),
    exampleBg: tidy(d.exampleBg),
    notes: d.notes?.trim() || undefined,
    tags: [...new Set(d.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))],
    lessonId: d.lessonId || undefined,
  }
}

export async function addEntry(draft: EntryDraft, source: Entry['source'] = 'typed'): Promise<string> {
  const d = clean(draft)
  if (!d.spanish) throw new Error('Spanish is required')
  const now = Date.now()
  const id = crypto.randomUUID()
  await db.entries.add({ ...d, id, spanishFolded: fold(d.spanish), source, createdAt: now, updatedAt: now, archived: false })
  return id
}

export async function updateEntry(id: string, draft: EntryDraft): Promise<void> {
  const d = clean(draft)
  if (!d.spanish) throw new Error('Spanish is required')
  const existing = await db.entries.get(id)
  if (!existing) throw new Error('Word not found')
  await db.entries.put({ ...existing, ...d, spanishFolded: fold(d.spanish), updatedAt: Date.now() })
}

/** Small changes made on the word page: a translation, a gender, an example sentence. */
export type EntryPatch = Partial<Pick<Entry, 'en' | 'bg' | 'gender' | 'exampleEs' | 'exampleEn' | 'exampleBg'>>

export async function patchEntry(id: string, patch: EntryPatch): Promise<void> {
  const tidied: EntryPatch = { ...patch }
  for (const k of ['en', 'bg', 'exampleEs', 'exampleEn', 'exampleBg'] as const) if (k in patch) tidied[k] = tidy(patch[k])
  await db.entries.update(id, { ...tidied, updatedAt: Date.now() })
}

/** Keeps an example sentence with the word (replacing the one it had). */
export function saveExample(id: string, ex: Pick<Entry, 'exampleEs' | 'exampleEn' | 'exampleBg'>): Promise<void> {
  return patchEntry(id, { exampleEs: ex.exampleEs, exampleEn: ex.exampleEn, exampleBg: ex.exampleBg })
}

/** Deletes a word and returns it, so the caller can offer Undo. */
export async function deleteEntry(id: string): Promise<Entry | undefined> {
  return db.transaction('rw', db.entries, db.deletions, async () => {
    const e = await db.entries.get(id)
    if (e) {
      await db.entries.delete(id)
      await rememberDeleted('entries', [id])
    }
    return e
  })
}

export async function restoreEntry(e: Entry): Promise<void> {
  await db.transaction('rw', db.entries, db.deletions, async () => {
    // A new time: if the other device already heard about the delete, the word still comes back there.
    await db.entries.put({ ...e, updatedAt: Date.now() })
    await forgetDeleted('entries', [e.id])
  })
}

/** Words already in the notebook with the same Spanish (ignoring accents and case). */
export async function findDuplicates(spanish: string, excludeId?: string): Promise<Entry[]> {
  const key = fold(spanish)
  if (!key) return []
  const hits = await db.entries.where('spanishFolded').equals(key).toArray()
  return hits.filter((e) => e.id !== excludeId)
}

/** Accent-insensitive match on Spanish, feminine form, translations and tags. `q` must already be folded. */
export function matchesQuery(e: Entry, q: string): boolean {
  if (!q) return true
  return (
    e.spanishFolded.includes(q) ||
    (!!e.feminine && fold(e.feminine).includes(q)) ||
    (!!e.bg && fold(e.bg).includes(q)) ||
    (!!e.en && fold(e.en).includes(q)) ||
    e.tags.some((t) => t.includes(q))
  )
}

/** Sort key for A→Z lists: ignores leading ¿ ¡ and other punctuation. */
export function sortKey(e: Pick<Entry, 'spanishFolded'>): string {
  return e.spanishFolded.replace(/^[^\p{L}\p{N}]+/u, '')
}

/**
 * A known feminine noun that takes "el": nouns that start with a stressed a- / ha- take "el" and "un" in the
 * singular (el agua, un aula), but stay feminine (el agua fría, las aguas).
 */
export function isFeminineWithEl(word: string): boolean {
  return STRESSED_A.has(word.trim().toLowerCase())
}
/** For a feminine noun: does it take "el" in the singular? (known list, or a written á- / há- at the start) */
export function takesEl(word: string): boolean {
  return isFeminineWithEl(word) || /^h?á/.test(word.trim().toLowerCase())
}

/** The article shown on the chip: el, la, el/la, los, las (nouns only). */
export function articleOf(e: Pick<Entry, 'type' | 'gender' | 'article' | 'feminine' | 'spanish'>): string | undefined {
  if (e.type !== 'noun') return undefined
  if (e.article) return e.article
  if (e.gender === 'm') return e.feminine ? 'el/la' : 'el'
  if (e.gender === 'f') return takesEl(e.spanish) ? 'el' : 'la'
  if (e.gender === 'mf') return 'el/la'
  return undefined
}

/** "médico / médica" or "casa". */
export function headword(e: Pick<Entry, 'spanish' | 'feminine'>): string {
  return e.feminine ? `${e.spanish} / ${e.feminine}` : e.spanish
}

/** What to pronounce: "la casa", "el médico". */
export function spokenForm(e: Pick<Entry, 'spanish' | 'type' | 'gender' | 'article' | 'feminine'>): string {
  const a = articleOf(e)
  if (!a || a === 'el/la') return e.spanish
  return `${a} ${e.spanish}`
}

/** The Spanish as a learner should say it: "la casa", "el médico / la médica", "los padres", "¿Qué tal?". */
export function spanishWithArticle(e: Pick<Entry, 'spanish' | 'type' | 'gender' | 'article' | 'feminine'>): string {
  const a = articleOf(e)
  if (!a) return headword(e)
  if (a === 'el/la') return e.feminine ? `el ${e.spanish} / la ${e.feminine}` : `el/la ${e.spanish}`
  return `${a} ${headword(e)}`
}

/** Adds several words at once (Paste a list). Returns the new ids, for Undo. */
export async function addEntries(drafts: EntryDraft[], source: Entry['source']): Promise<string[]> {
  const now = Date.now()
  const rows: Entry[] = []
  drafts.forEach((draft, i) => {
    const d = clean(draft)
    if (!d.spanish) return
    // +i keeps the list order when sorting by "newest" or introducing new flashcards.
    rows.push({ ...d, id: crypto.randomUUID(), spanishFolded: fold(d.spanish), source, createdAt: now + i, updatedAt: now + i, archived: false })
  })
  await db.entries.bulkAdd(rows)
  return rows.map((r) => r.id)
}

/** Removes words added by mistake (Undo after Paste a list). */
export async function deleteEntries(ids: string[]): Promise<void> {
  await db.transaction('rw', db.entries, db.deletions, async () => {
    await db.entries.bulkDelete(ids)
    await rememberDeleted('entries', ids)
  })
}
