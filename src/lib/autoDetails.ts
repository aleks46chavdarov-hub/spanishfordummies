/**
 * What the Add form works out by itself from the Spanish the learner types: "la casa" → noun, feminine;
 * "escuchar" → verb; "español/a" → adjective with its feminine. Only the Spanish is ever required.
 */
import type { Entry, WordType } from './db'
import type { EntryDraft } from './entries'
import { detectType, guessGender, type Gender } from './grammar'
import { analyseSpanish } from './parseList'

export interface AutoDetails {
  /** The Spanish without its article. */
  spanish: string
  type: WordType
  typeSure: boolean
  gender?: Gender
  genderSure: boolean
  article?: Entry['article']
  feminine?: string
}

export function autoDetails(input: string): AutoDetails {
  const a = analyseSpanish(input)
  let t = a.type ? { type: a.type, sure: true } : detectType(a.spanish)
  // "médico/a" looks like an adjective pair, but médico names a person: el médico / la médica.
  if (a.type === 'adjective' && a.feminine) {
    const d = detectType(a.spanish)
    if (d.type === 'noun' && d.sure) t = d
  }
  let gender = a.gender
  let genderSure = !!a.gender
  if (t.type === 'noun' && !gender) {
    const g = guessGender(a.spanish)
    gender = g.gender
    genderSure = g.sure
  }
  return { spanish: a.spanish, type: t.type, typeSure: t.sure, gender, genderSure, article: a.article, feminine: a.feminine }
}

/** The draft as it will be saved: the detected type and gender fill in what the learner didn't set. */
export function withAutoDetails(d: EntryDraft): EntryDraft {
  const a = autoDetails(d.spanish)
  const noun = a.type === 'noun'
  return {
    ...d,
    spanish: a.spanish,
    type: a.type,
    gender: noun && a.genderSure ? a.gender : undefined,
    article: noun ? a.article : undefined,
    feminine: d.feminine?.trim() || a.feminine,
  }
}

/** A noun typed with its article ("la casa") keeps the article out of the word itself. */
export function splitArticle(d: EntryDraft): EntryDraft {
  if (d.type !== 'noun') return d
  const a = analyseSpanish(d.spanish)
  if (!a.gender || a.type !== 'noun') return d
  return { ...d, spanish: a.spanish, gender: d.gender ?? a.gender, article: d.article ?? a.article, feminine: d.feminine || a.feminine }
}
