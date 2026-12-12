import type { Entry } from './db'
import { articleOf, takesEl } from './entries'
import { fold, forgiveKeyboard } from './text'

export type Verdict = 'correct' | 'accent' | 'almost' | 'wrong'

export interface Check {
  verdict: Verdict
  /** Short, friendly explanation shown under the answer. */
  note?: string
}

const ARTICLES = ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas']

/** Strip punctuation that never matters for an answer (¿¡?!.,"…) and parenthesised extras. */
function bare(s: string): string {
  return s
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[¿¡?!.,;:"“”«»…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Edit distance (Levenshtein), small strings only. */
export function distance(a: string, b: string): number {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

/** Typos we forgive as "almost": one slip in short words, two in long ones. */
function closeEnough(a: string, b: string): boolean {
  const n = Math.max(a.length, b.length)
  if (n < 4) return false
  return distance(a, b) <= (n >= 9 ? 2 : 1)
}

/**
 * The accepted answers for a translation field, e.g.
 * "виждам; гледам" → [виждам, гледам]; "сервитьор / сервитьорка" → both; "to ask for; to order" → both.
 * The full text is accepted too.
 */
export function translationVariants(text: string, lang: 'en' | 'bg'): string[] {
  const parts = [text, ...text.split(/[;,/]/)]
  const out = new Set<string>()
  for (const p of parts) {
    let v = fold(bare(p))
    if (!v) continue
    out.add(v)
    if (lang === 'en') {
      v = v.replace(/^(to|the|a|an) /, '')
      if (v) out.add(v)
    }
  }
  return [...out]
}

/** Check a typed translation (Spanish → BG/EN). Case, punctuation and "to …"/"the …" don't matter. */
export function checkTranslation(input: string, expected: string, lang: 'en' | 'bg'): Check {
  const variants = translationVariants(expected, lang)
  const typed = translationVariants(input, lang)
  if (!typed.length) return { verdict: 'wrong' }
  if (typed.some((t) => variants.includes(t))) return { verdict: 'correct' }
  if (typed.some((t) => variants.some((v) => closeEnough(t, v)))) {
    return { verdict: 'almost', note: 'Almost: check the spelling.' }
  }
  return { verdict: 'wrong' }
}

/** Accepted Spanish forms of an entry: "médico", "médica", "médico/médica" (no article). */
function spanishVariants(e: Pick<Entry, 'spanish' | 'feminine'>): string[] {
  const forms = [e.spanish, ...(e.feminine ? [e.feminine, `${e.spanish} ${e.feminine}`] : [])]
  return forms.map((f) => bare(f).toLowerCase())
}

function splitArticle(s: string): { article?: string; word: string } {
  const [first, ...rest] = s.split(' ')
  if (rest.length && ARTICLES.includes(fold(first))) return { article: fold(first), word: rest.join(' ') }
  return { word: s }
}

/**
 * Check a typed Spanish answer (BG/EN → Spanish).
 * - Accents: accepted, but flagged ("mind the accent").
 * - Articles: optional; a wrong one (el/la) is flagged as "almost".
 * - One small typo: "almost".
 */
export function checkSpanish(
  input: string,
  e: Pick<Entry, 'spanish' | 'feminine' | 'type' | 'gender' | 'article'>,
): Check {
  return forgiveKeyboard(input, (s) => checkLatin(s, e))
}

function checkLatin(input: string, e: Pick<Entry, 'spanish' | 'feminine' | 'type' | 'gender' | 'article'>): Check {
  const typedFull = bare(input.replace(/\//g, ' ')).toLowerCase()
  if (!typedFull) return { verdict: 'wrong' }
  const variants = spanishVariants(e)

  // Phrases may start with an article themselves ("la semana que viene"): try the whole text first.
  const candidates = [{ word: typedFull, article: undefined as string | undefined }, splitArticle(typedFull)]
  const expectedArticle = articleOf(e)

  for (const { word, article } of candidates) {
    const exact = variants.includes(word)
    const folded = variants.some((v) => fold(v) === fold(word))
    if (!exact && !folded) continue
    if (article && expectedArticle && !expectedArticle.split('/').includes(article.replace(/^un$/, 'el').replace(/^una$/, 'la'))) {
      const note =
        e.gender === 'f' && expectedArticle === 'el' && takesEl(e.spanish)
          ? `It's feminine, but takes el before a stressed a-: el ${e.spanish}.`
          : `Mind the gender: ${expectedArticle} ${e.spanish}.`
      return { verdict: 'almost', note }
    }
    if (exact) return { verdict: 'correct' }
    return { verdict: 'accent', note: `Mind the accent: ${e.feminine ? `${e.spanish} / ${e.feminine}` : e.spanish}` }
  }

  const word = splitArticle(typedFull).word
  if (variants.some((v) => closeEnough(fold(word), fold(v)) || closeEnough(fold(typedFull), fold(v)))) {
    return { verdict: 'almost', note: 'Almost: check the spelling.' }
  }
  return { verdict: 'wrong' }
}
