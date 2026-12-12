/** Your lesson material in one place: search across lessons, notes, grammar sheets and files. */
import type { GrammarBlock, GrammarSheet, Lesson, LessonFile } from './db'
import { fileTitle } from './files'
import { fold } from './text'

export interface Hit {
  kind: 'lesson' | 'sheet' | 'file'
  id: string
  title: string
  /** The words around the match, when it was found in the text (not the title). */
  snippet?: { before: string; match: string; after: string }
  to: string
  /** For sorting: newest first among equally good matches. */
  at: number
  /** Lesson files: the lesson they belong to. */
  lessonId?: string
  file?: LessonFile
}

const foldRaw = (s: string) =>
  s
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()

/** Like fold(), but every character keeps its place, so a match can be cut out of the original text. */
function foldAligned(s: string): string {
  const f = foldRaw(s)
  if (f.length === s.length) return f
  let out = ''
  for (const ch of s) {
    const c = foldRaw(ch)
    out += c.length === ch.length ? c : ch
  }
  return out
}

/** The words around the first match of `q` (already folded) in `text`, or undefined when it isn't there. */
export function snippet(text: string, q: string, around = 48): Hit['snippet'] {
  const flat = text.replace(/\s+/g, ' ').trim()
  const i = foldAligned(flat).indexOf(q)
  if (i < 0) return undefined
  let start = Math.max(0, i - around)
  if (start > 0) {
    const sp = flat.indexOf(' ', start)
    start = sp >= 0 && sp < i ? sp + 1 : start
  }
  let end = Math.min(flat.length, i + q.length + around * 1.5)
  if (end < flat.length) {
    const sp = flat.lastIndexOf(' ', end)
    end = sp > i + q.length ? sp : end
  }
  return {
    before: (start > 0 ? '…' : '') + flat.slice(start, i),
    match: flat.slice(i, i + q.length),
    after: flat.slice(i + q.length, end) + (end < flat.length ? '…' : ''),
  }
}

export function sheetText(blocks: GrammarBlock[]): string {
  return blocks
    .map((b) => (b.t === 'table' ? [b.head.join(' '), ...b.rows.map((r) => r.join(' '))].join('\n') : 'items' in b ? b.items.join('\n') : b.text))
    .join('\n')
}

/**
 * Finds `query` (accents and capitals don't matter) in lesson titles and notes, grammar sheets, file names and
 * the text inside files. Title matches come first, then matches in the text; newest first within each.
 */
export function searchMaterial(
  query: string,
  { lessons, sheets, files }: { lessons: Lesson[]; sheets: GrammarSheet[]; files: LessonFile[] },
  limit = 40,
): Hit[] {
  const q = fold(query)
  if (q.length < 2) return []
  const inTitle = (s: string) => foldAligned(s.replace(/\s+/g, ' ')).includes(q)
  const titled: Hit[] = []
  const texted: Hit[] = []
  const add = (hit: Omit<Hit, 'snippet'>, title: string, text: string) => {
    if (inTitle(title)) titled.push({ ...hit, snippet: text ? snippet(text, q) : undefined })
    else {
      const s = text ? snippet(text, q) : undefined
      if (s) texted.push({ ...hit, snippet: s })
    }
  }
  for (const l of lessons) {
    add({ kind: 'lesson', id: l.id, title: l.title, to: `/lessons/${l.id}`, at: Date.parse(l.date) || l.createdAt }, l.title, l.notes)
  }
  for (const s of sheets) {
    add({ kind: 'sheet', id: s.id, title: s.title, to: `/grammar/${s.id}`, at: 0 }, `${s.title} ${s.subtitle ?? ''}`, sheetText(s.blocks))
  }
  for (const f of files) {
    add({ kind: 'file', id: f.id, title: fileTitle(f), to: `/files/${f.id}`, at: f.createdAt, lessonId: f.lessonId, file: f }, f.name, f.text ?? '')
  }
  const newest = (a: Hit, b: Hit) => b.at - a.at
  return [...titled.sort(newest), ...texted.sort(newest)].slice(0, limit)
}
