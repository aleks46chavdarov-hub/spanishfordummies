import type { Entry, WordType } from './db'
import { detectType, guessGender } from './grammar'
import { STRESSED_A } from './lexicon'
import { fixLookalikes, fold, hasCyrillic } from './text'

/** One word found in a pasted list, before it's added to the notebook. */
export interface ParsedItem {
  key: string
  line: string
  spanish: string
  bg?: string
  en?: string
  type: WordType
  gender?: Entry['gender']
  article?: Entry['article']
  feminine?: string
  /** Cyrillic look-alike letters in the Spanish were replaced (а → a). */
  fixed?: boolean
}

// Between parts: |  tab  " - "  " – "  " — "  " = "  "->"  "→"  ": "
export const SEP = /\s*\|\s*|\t+|\s+[-–—=]\s+|\s*[–—→]\s*|\s*->\s*|:\s+/
const BULLET = /^\s*(?:[-•*·▪◦‣]|\d{1,3}[.)])\s+/
// "Lección 5: la familia", "Unidad 2", "Урок 3 – Семейството": headings of a page, not words.
const HEADING = /^(?:lecci[oó]n|unidad|tema|m[oó]dulo|cap[ií]tulo|lesson|unit|урок|тема|модул|глава)\s*\d+\b/iu

const latinCount = (s: string) => (s.match(/\p{Script=Latin}/gu) ?? []).length
const cyrCount = (s: string) => (s.match(/\p{Script=Cyrillic}/gu) ?? []).length

/** The feminine of "médico/a", "español/a", "alemán/a", "inglés/a", "profesor/a". */
export function feminineOf(m: string): string {
  if (/o$/.test(m)) return m.slice(0, -1) + 'a'
  // alemán → alemana, inglés → inglesa (the accent goes away when a syllable is added)
  if (/[áéíóú][ns]$/.test(m)) return m.slice(0, -2) + m.at(-2)!.normalize('NFD')[0] + m.at(-1) + 'a'
  return m + 'a'
}

interface Spanish {
  spanish: string
  type?: WordType
  gender?: Entry['gender']
  article?: Entry['article']
  feminine?: string
}

/** Reads articles and gender pairs out of the Spanish part. */
export function analyseSpanish(raw: string): Spanish {
  const s = raw.replace(/\s+/g, ' ').trim()
  let m: RegExpMatchArray | null

  // el médico/la médica · el médico / la médica
  if ((m = s.match(/^el\s+(\S+)\s*\/\s*la\s+(\S+)$/i))) return { spanish: m[1], feminine: m[2], gender: 'm', type: 'noun' }
  // el/la estudiante
  if ((m = s.match(/^el\s*\/\s*la\s+(.+)$/i))) return { spanish: m[1], gender: 'mf', type: 'noun' }
  // el médico/a · el profesor (-a) · el alemán, -a
  if ((m = s.match(/^el\s+(\S+?)\s*(?:\/\s*|\(\s*-|,\s*-)a\)?$/i))) return { spanish: m[1], feminine: feminineOf(m[1]), gender: 'm', type: 'noun' }
  // los padres · las gafas (plural-only)
  if ((m = s.match(/^(los|las)\s+(.+)$/i))) return { spanish: m[2], article: m[1].toLowerCase() as 'los' | 'las', gender: m[1].toLowerCase() === 'los' ? 'm' : 'f', type: 'noun' }
  // el/la/un/una + noun (only for 1–2 word nouns; "la semana que viene" stays a phrase)
  if ((m = s.match(/^(el|la|un|una)\s+(\S+(?:\s\S+)?)$/i))) {
    const art = m[1].toLowerCase()
    // el agua, un aula: feminine words that take el / un
    const masc = (art === 'el' || art === 'un') && !STRESSED_A.has(m[2].toLowerCase())
    return { spanish: m[2], gender: masc ? 'm' : 'f', type: 'noun' }
  }
  // médico/médica · español/española
  if ((m = s.match(/^(\S+)\s*\/\s*(\S+)$/)) && fold(m[2]).startsWith(fold(m[1]).slice(0, 3))) {
    return { spanish: m[1], feminine: m[2], type: 'adjective' }
  }
  // español/a · español, -a · español (-a)
  if ((m = s.match(/^(\S+?)\s*(?:\/\s*|\(\s*-|,\s*-)a\)?$/))) return { spanish: m[1], feminine: feminineOf(m[1]), type: 'adjective' }
  return { spanish: s }
}

/** The kind of word, worked out from the Spanish (and its gender when that's certain). */
function details(a: Spanish): Pick<ParsedItem, 'type' | 'gender'> {
  let type = a.type
  // "médico/a" looks like an adjective pair, but médico names a person: el médico / la médica.
  if (type === 'adjective' && a.feminine) {
    const d = detectType(a.spanish)
    if (d.type === 'noun' && d.sure) type = 'noun'
  }
  type ??= detectType(a.spanish).type
  if (type !== 'noun' || a.gender) return { type, gender: a.gender }
  const g = guessGender(a.spanish)
  return { type, gender: g.sure ? g.gender : undefined }
}

/**
 * Turns a pasted list into words. One word per line, parts separated by |, tab, " - ", "–", "=", ":" …
 * The Spanish part is the first part written in Latin letters, Bulgarian the first in Cyrillic,
 * English the second Latin part. Lines without any Spanish (headings in Bulgarian, empty lines) and numbered
 * headings ("Lección 5: la familia") are skipped.
 */
export function parseList(text: string): ParsedItem[] {
  const out: ParsedItem[] = []
  const seen = new Set<string>()
  text.split(/\r?\n/).forEach((rawLine, i) => {
    const line = rawLine.replace(BULLET, '').trim()
    if (!line || !/\p{L}/u.test(line) || HEADING.test(line)) return

    let spanishPart: string | undefined
    let fixed = false
    const latin: string[] = []
    const cyr: string[] = []
    for (const part of line.split(SEP).map((p) => p.trim()).filter(Boolean)) {
      if (cyrCount(part) > latinCount(part)) cyr.push(part)
      else if (hasCyrillic(part)) {
        // Mostly Latin with a stray Cyrillic look-alike (Bulgarian keyboard): fix it.
        const f = fixLookalikes(part)
        if (f) {
          latin.push(f)
          if (!spanishPart) fixed = true
        } else cyr.push(part)
      } else latin.push(part)
      if (!spanishPart && latin.length) spanishPart = latin[0]
    }
    if (!spanishPart) return

    const en = latin[1]
    const bg = cyr.length ? cyr.join('; ') : undefined
    const a = analyseSpanish(spanishPart)
    const key = `${fold(a.spanish)}|${i}`
    const dupKey = fold(a.spanish)
    if (seen.has(dupKey)) return // the same word twice in one list
    seen.add(dupKey)
    out.push({
      key,
      line,
      spanish: a.spanish,
      bg,
      en,
      ...details(a),
      article: a.article,
      feminine: a.feminine,
      fixed: fixed || undefined,
    })
  })
  return out
}

/** Prompt for the ChatGPT bridge: photo of notes in, a list in our format out. */
export const CHATGPT_PROMPT = `I'm learning Spanish (Spain); my first language is Bulgarian. The photo shows my notes.
List every Spanish word and phrase in it, one per line, in exactly this format:
spanish | bulgarian | english

Rules:
- Nouns with their article: la casa, el problema. Plural-only nouns: los padres.
- Words with a feminine form as a pair: el médico/la médica (adjectives: español/española).
- Verbs in the infinitive: vivir, levantarse.
- Keep accents, ñ, ¿ and ¡ exactly. Use Spain Spanish.
- If my notes already have a translation, use it. Otherwise add a short, common one.
- No numbering, no headings, no explanations: only the lines.`
