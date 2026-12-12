/**
 * Word details, worked out on the phone (no internet, no AI): what kind of word it is, its gender and articles,
 * its plural, the four forms of an adjective, and how a verb conjugates (regular or not, and where).
 * Rules cover most words; lexicon.ts holds the exceptions. Every answer comes with a short "why" for learning.
 */
import { conjugate, type Conjugation } from './conjugate'
import type { Entry, WordType } from './db'
import {
  ADJECTIVES,
  ADVERBS,
  ALSO,
  APOCOPE,
  COMMON_GENDER,
  FEMININE,
  FEMININE_OF,
  FUNCTION_WORDS,
  GUSTAR_LIKE,
  IRREGULAR_PLURAL,
  MASCULINE,
  NOUNS,
  PLURAL_ONLY,
  STRESSED_A,
  UNCOUNTABLE,
} from './lexicon'

export type Gender = 'm' | 'f' | 'mf'

const lower = (s: string) => s.trim().toLowerCase()
const STRONG = 'aeoáéó'
const VOWEL = /[aeiouáéíóúü]/
const ACCENT: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' }
const PLAIN: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' }

// ─── Syllables and stress (just enough for plurals) ─────────────────────────────────────────────────────────

/** Vowel groups ≈ syllable nuclei. Two strong vowels side by side (po-e-ta) are two syllables. */
function vowelGroups(w: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = []
  for (let i = 0; i < w.length; i++) {
    if (!VOWEL.test(w[i])) continue
    // u in gue/gui/que/qui is silent
    if (w[i] === 'u' && /[gq]/.test(w[i - 1] ?? '') && /[eiéí]/.test(w[i + 1] ?? '')) continue
    const last = out.at(-1)
    const prev = w[i - 1]
    const joins =
      last && last.end === i && !(STRONG.includes(prev) && STRONG.includes(w[i])) && !/[íú]/.test(w[i]) && !/[íú]/.test(prev)
    if (joins) last.end = i + 1
    else out.push({ start: i, end: i + 1 })
  }
  return out
}

export const syllables = (w: string) => Math.max(1, vowelGroups(lower(w)).length)

/** A written í / ú next to another vowel (país, raíz, baúl) marks a hiatus: that accent stays in the plural. */
const hiatusAccent = (w: string, i: number) => /[íú]/.test(w[i]) && (VOWEL.test(w[i - 1] ?? '') || VOWEL.test(w[i + 1] ?? ''))

/** Puts a written accent on the stressed vowel of the second-to-last syllable (exam → exámenes). */
function accentPenultimate(w: string): string {
  const groups = vowelGroups(w)
  const g = groups.at(-2)
  if (!g) return w
  // In a diphthong the accent goes on the strong vowel (a, e, o), else on the second vowel.
  let i = g.start
  for (let k = g.start; k < g.end; k++) if (STRONG.includes(w[k])) i = k
  if (!STRONG.includes(w[i])) i = g.end - 1
  return w.slice(0, i) + (ACCENT[w[i]] ?? w[i]) + w.slice(i + 1)
}

/** Removes the written accent from the last syllable (canción → cancion-), unless it marks a hiatus. */
function dropLastAccent(w: string): string {
  const i = w.search(/[áéíóú][^aeiouáéíóú]*$/)
  if (i < 0 || hiatusAccent(w, i)) return w
  return w.slice(0, i) + PLAIN[w[i]] + w.slice(i + 1)
}

const lastSyllableStressed = (w: string) => /[áéíóú][^aeiouáéíóú]*$/.test(w) && !/[áéíóú].*[aeiouáéíóú][^aeiouáéíóú]*[aeiouáéíóú]/.test(w)

// ─── Plural ─────────────────────────────────────────────────────────────────────────────────────────────────

export interface Plural {
  plural: string
  why: string
}

function pluralOfWord(word: string): Plural {
  const w = lower(word)
  if (IRREGULAR_PLURAL[w]) return { plural: IRREGULAR_PLURAL[w], why: 'A plural to learn by heart.' }
  const last = w.at(-1) ?? ''
  if (/[aeiou]/.test(last)) return { plural: w + 's', why: 'Ends in a vowel: add -s.' }
  if (/[áéó]/.test(last)) return { plural: w + 's', why: 'Ends in a stressed vowel: add -s.' }
  if (/[íú]/.test(last)) return { plural: w + 's', why: 'Ends in a stressed -í / -ú: add -s (sometimes -es too).' }
  if (last === 'y') return { plural: w + 'es', why: 'Ends in -y: add -es (la ley → las leyes).' }
  if (last === 'z') return { plural: w.slice(0, -1) + 'ces', why: '-z becomes -c, then add -es (la luz → las luces).' }
  if (last === 's' || last === 'x') {
    if (syllables(w) === 1) return { plural: w + 'es', why: 'A one-syllable word in -s: add -es (el mes → los meses).' }
    if (lastSyllableStressed(w)) {
      const p = dropLastAccent(w) + 'es'
      return { plural: p, why: p.includes('́') || /[áéíóú]/.test(p) ? 'Stressed last syllable: add -es.' : 'Stressed last syllable: add -es, and the written accent goes away.' }
    }
    return { plural: w, why: 'Ends in an unstressed -s: the plural is the same word (el lunes → los lunes).' }
  }
  if (/[lrndj]$/.test(w) || w.endsWith('ch')) {
    if (lastSyllableStressed(w)) {
      const p = dropLastAccent(w) + 'es'
      return {
        plural: p,
        why: /[áéíóú]/.test(p) ? 'Ends in a consonant: add -es.' : 'Add -es; the written accent goes away (la canción → las canciones).',
      }
    }
    if (last === 'n' && !/[áéíóú]/.test(w) && syllables(w) >= 2) {
      return { plural: accentPenultimate(w) + 'es', why: 'Add -es and a written accent, so the stress stays put (joven → jóvenes).' }
    }
    return { plural: w + 'es', why: 'Ends in a consonant: add -es.' }
  }
  return { plural: w + 's', why: 'A borrowed word: add -s.' }
}

const LINKS = new Set(['de', 'del', 'con', 'para', 'sin', 'en', 'a', 'al'])

/** The plural of a noun or adjective (also "fin de semana" → "fines de semana", "agua mineral" → "aguas minerales"). */
export function pluralOf(word: string): Plural {
  const parts = word.trim().split(/\s+/)
  if (parts.length === 1) return pluralOfWord(parts[0])
  const link = parts.findIndex((p) => LINKS.has(lower(p)))
  if (link > 0) {
    const head = pluralOfWord(parts.slice(0, link).join(' ').split(' ').at(-1)!)
    const before = parts.slice(0, link - 1).map((p) => pluralOfWord(p).plural)
    return { plural: [...before, head.plural, ...parts.slice(link)].join(' '), why: 'Only the main word changes: ' + head.why.charAt(0).toLowerCase() + head.why.slice(1) }
  }
  return { plural: parts.map((p) => pluralOfWord(p).plural).join(' '), why: 'Both words change.' }
}

// ─── Gender ─────────────────────────────────────────────────────────────────────────────────────────────────

export interface GenderGuess {
  gender?: Gender
  /** true: from the word lists or a reliable ending. false: a hint only. */
  sure: boolean
  why: string
}

const GREEK_MA = 'Many words in -ma come from Greek and are masculine: el problema, el tema, el idioma.'

/** What the ending alone says (no word lists). */
function genderByEnding(w: string): GenderGuess {
  if (/ión$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -ión are feminine (la canción, la estación).' }
  if (/(dad|tad|ud)$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -dad, -tad and -tud are feminine (la ciudad, la amistad, la salud).' }
  if (/umbre$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -umbre are feminine (la costumbre).' }
  if (/(sis|itis)$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -sis and -itis are feminine (la crisis).' }
  if (/ie$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -ie are feminine (la serie).' }
  if (/triz$/.test(w)) return { gender: 'f', sure: true, why: 'Nouns ending in -triz are feminine (la actriz).' }
  if (/aje$/.test(w)) return { gender: 'm', sure: true, why: 'Nouns ending in -aje are masculine (el viaje, el garaje).' }
  if (/[aá]$/.test(w)) return { gender: 'f', sure: true, why: 'Most nouns ending in -a are feminine (la casa).' }
  if (/o$/.test(w)) return { gender: 'm', sure: true, why: 'Most nouns ending in -o are masculine (el libro).' }
  if (/or$/.test(w)) return { gender: 'm', sure: true, why: 'Nouns ending in -or are usually masculine (el color).' }
  if (/[óáéíú]n$/.test(w)) return { gender: 'm', sure: true, why: 'Nouns ending in a stressed -ón, -án, -ín are usually masculine (el corazón, el jardín).' }
  if (/ez$/.test(w) && syllables(w) >= 2) return { gender: 'f', sure: true, why: 'Nouns in -ez that name a quality are feminine (la vejez, la rapidez).' }
  if (/[éó]$/.test(w)) return { gender: 'm', sure: true, why: 'Nouns ending in a stressed -é or -ó are masculine (el café).' }
  if (/e$/.test(w)) return { sure: false, why: 'Nouns ending in -e can be el or la: learn this one with its article.' }
  if (/[dz]$/.test(w)) return { sure: false, why: 'This ending can be el or la: learn this one with its article.' }
  return { gender: 'm', sure: false, why: 'Nouns ending in a consonant are usually masculine.' }
}

const SHORT_FORMS: Record<string, string> = {
  foto: 'Short for la fotografía, so it stays feminine.',
  moto: 'Short for la motocicleta, so it stays feminine.',
  radio: 'Short for la radiodifusión, so it stays feminine.',
  bici: 'Short for la bicicleta, so it stays feminine.',
  tele: 'Short for la televisión, so it stays feminine.',
  peli: 'Short for la película, so it stays feminine.',
  uni: 'Short for la universidad, so it stays feminine.',
  cole: 'Short for el colegio, so it stays masculine.',
  finde: 'Short for el fin de semana, so it stays masculine.',
  cumple: 'Short for el cumpleaños, so it stays masculine.',
}

const DAYS = new Set('lunes martes miércoles jueves viernes sábado domingo'.split(' '))
const MONTHS = new Set('enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '))

/** Why a noun has its gender: the rule it follows, or the exception it is. */
export function explainGender(word: string, gender: Gender): string {
  const w = lower(word).split(/\s+/)[0]
  if (gender === 'mf') {
    return /ista$/.test(w)
      ? `Words in -ista are the same for men and women: el ${w} / la ${w}.`
      : `The same word for a man or a woman: el ${w} / la ${w}.`
  }
  if (gender === 'f' && STRESSED_A.has(w)) {
    return `Feminine, but it takes el in the singular because it starts with a stressed a: el ${w}, las ${pluralOf(w).plural}.`
  }
  if (SHORT_FORMS[w]) return SHORT_FORMS[w]
  if (w === 'día') return 'A famous exception: el día (buenos días) is masculine.'
  if (DAYS.has(w)) return 'Days of the week are masculine: el lunes, los lunes (and “on Monday” is just el lunes).'
  if (MONTHS.has(w)) return 'Months are masculine, and written with a small letter: el ' + w + '.'
  if (w === 'mano') return 'A famous exception: la mano is feminine.'
  const byEnding = genderByEnding(w)
  if (byEnding.gender === gender) return byEnding.why
  if (gender === 'm' && /ma$/.test(w)) return `An exception: ${GREEK_MA}`
  if (byEnding.gender && byEnding.sure) {
    const ending = w.endsWith('ión') ? '-ión' : `-${w.slice(-1)}`
    return `An exception: most nouns in ${ending} are ${byEnding.gender === 'm' ? 'masculine' : 'feminine'}, but this one is ${gender === 'm' ? 'masculine' : 'feminine'}.`
  }
  return 'The ending doesn’t tell you: learn it with its article.'
}

/** The gender of a noun, from the word lists or its ending. */
export function guessGender(word: string): GenderGuess {
  const w = lower(word).split(/\s+/)[0]
  if (!w) return { sure: false, why: '' }
  if (COMMON_GENDER.has(w) || (/ista$/.test(w) && !FEMININE.has(w))) return { gender: 'mf', sure: true, why: explainGender(w, 'mf') }
  if (FEMININE.has(w) || STRESSED_A.has(w)) return { gender: 'f', sure: true, why: explainGender(w, 'f') }
  if (MASCULINE.has(w) || FEMININE_OF[w]) return { gender: 'm', sure: true, why: explainGender(w, 'm') }
  return genderByEnding(w)
}

// ─── Kind of word ───────────────────────────────────────────────────────────────────────────────────────────

const INFINITIVE = /^\p{L}*(ar|er|ir|ír)(se)?$/u

export interface TypeGuess {
  type: WordType
  /** false when it's only a best guess (the form shows "Not right? Change"). */
  sure: boolean
}

/** What kind of word this is (the Spanish without its article). */
export function detectType(spanish: string): TypeGuess {
  const s = spanish.trim()
  const w = lower(s)
  if (!w) return { type: 'noun', sure: false }
  if (/[¿¡?!.]/.test(s)) return { type: 'phrase', sure: true }
  const words = w.split(/\s+/)
  if (words.length > 1) {
    if (INFINITIVE.test(words[0]) && conjugate(words[0]) && !NOUNS.has(words[0])) return { type: 'expression', sure: true }
    return { type: 'phrase', sure: false }
  }
  if (FUNCTION_WORDS.has(w)) return { type: 'other', sure: true }
  if (ADVERBS.has(w) || /.mente$/.test(w)) return { type: 'adverb', sure: true }
  // joven is mostly an adjective ("Also a noun: el / la joven"), even though it's in the noun lists too.
  const mainlyNot = ALSO[w]?.startsWith('Also a noun')
  if (!mainlyNot && (NOUNS.has(w) || MASCULINE.has(w) || FEMININE.has(w) || COMMON_GENDER.has(w) || PLURAL_ONLY.has(w))) {
    return { type: 'noun', sure: true }
  }
  if (ADJECTIVES.has(w) || (/a$/.test(w) && ADJECTIVES.has(w.slice(0, -1) + 'o'))) return { type: 'adjective', sure: true }
  if (FEMININE_OF[w] || STRESSED_A.has(w)) return { type: 'noun', sure: true }
  if (INFINITIVE.test(w) && conjugate(w)) return { type: 'verb', sure: true }
  if (/(oso|ble|ivo|iva|ísimo|ísima)$/.test(w)) return { type: 'adjective', sure: true }
  if (/(ado|ido)$/.test(w)) return { type: 'adjective', sure: false }
  if (/(ción|sión|dad|tad|tud|aje|umbre|ista|o|a)$/.test(w)) return { type: 'noun', sure: true }
  return { type: 'noun', sure: false }
}

// ─── Nouns ──────────────────────────────────────────────────────────────────────────────────────────────────

export interface NounInfo {
  gender?: Gender
  /** Gender came from a guess that may be wrong. */
  genderSure: boolean
  genderWhy: string
  /** The feminine of a person noun: médico → médica. */
  feminine?: string
  singular: { def: string; indef: string }
  plural?: { def: string; indef: string; why: string }
  pluralOnly: boolean
  uncountable: boolean
  /** a + el = al, de + el = del (masculine nouns). */
  contraction?: { al: string; del: string }
}

/** el / la / el/la … for the singular. */
function singularArticles(word: string, gender: Gender | undefined): { def: string; indef: string } {
  const w = lower(word).split(/\s+/)[0]
  if (gender === 'f') return STRESSED_A.has(w) || /^h?á/.test(w) ? { def: 'el', indef: 'un' } : { def: 'la', indef: 'una' }
  if (gender === 'm') return { def: 'el', indef: 'un' }
  if (gender === 'mf') return { def: 'el / la', indef: 'un / una' }
  return { def: 'el / la', indef: 'un / una' }
}

export function nounInfo(e: Pick<Entry, 'spanish' | 'gender' | 'article' | 'feminine' | 'plural'>): NounInfo {
  const word = e.spanish.trim()
  const w = lower(word)
  const guess = e.gender ? { gender: e.gender, sure: true, why: explainGender(word, e.gender) } : guessGender(word)
  const gender = guess.gender
  const pluralOnly = !!e.article || PLURAL_ONLY.has(w)
  const uncountable = UNCOUNTABLE.has(w)
  const feminine = e.feminine ?? (gender === 'm' ? FEMININE_OF[w] : undefined)
  const sg = singularArticles(word, gender)
  const info: NounInfo = {
    gender,
    genderSure: guess.sure,
    genderWhy: guess.why,
    feminine,
    singular: { def: `${sg.def} ${word}`, indef: `${sg.indef} ${word}` },
    pluralOnly,
    uncountable,
  }
  if (pluralOnly) {
    const art = e.article ?? (gender === 'f' ? 'las' : 'los')
    info.plural = { def: `${art} ${word}`, indef: `${art === 'las' ? 'unas' : 'unos'} ${word}`, why: 'Usually used in the plural.' }
    info.singular = { def: '', indef: '' }
    return info
  }
  const p = e.plural ? { plural: e.plural.replace(/^(los|las)\s+/i, ''), why: 'Saved with the word.' } : pluralOf(word)
  const pl = gender === 'f' ? ['las', 'unas'] : gender === 'm' ? ['los', 'unos'] : ['los / las', 'unos / unas']
  if (!uncountable) info.plural = { def: `${pl[0]} ${p.plural}`, indef: `${pl[1]} ${p.plural}`, why: p.why }
  if (gender === 'm' || gender === 'mf') info.contraction = { al: `al ${word}`, del: `del ${word}` }
  return info
}

// ─── Adjectives ─────────────────────────────────────────────────────────────────────────────────────────────

export interface AdjectiveInfo {
  ms: string
  fs: string
  mp: string
  fp: string
  /** Same form for masculine and feminine. */
  sameForBoth: boolean
  why: string
  /** bueno → buen (before a masculine noun). */
  short?: string
}

const COMPARATIVES = new Set('mejor peor mayor menor superior inferior anterior posterior exterior interior ulterior'.split(' '))
const INVARIABLE_ON = new Set('marrón común cortés montés'.split(' '))

/** The four forms of an adjective: alto, alta, altos, altas. */
export function adjectiveInfo(masculine: string, feminine?: string): AdjectiveInfo {
  const m = lower(masculine)
  const make = (fs: string, why: string): AdjectiveInfo => ({
    ms: m,
    fs,
    mp: pluralOf(m).plural,
    fp: pluralOf(fs).plural,
    sameForBoth: fs === m,
    why,
    ...(APOCOPE[m] ? { short: APOCOPE[m] } : {}),
  })
  if (feminine) {
    // A saved feminine that follows the rule gets the rule's explanation.
    const byRule = adjectiveInfo(m)
    if (byRule.fs === lower(feminine)) return byRule
    return make(lower(feminine), lower(feminine) === m ? 'One form for masculine and feminine.' : 'Masculine and feminine forms, as saved with the word.')
  }
  if (/o$/.test(m)) return make(m.slice(0, -1) + 'a', '-o for masculine, -a for feminine, then add -s for the plural.')
  if (FEMININE_OF[m]) return make(FEMININE_OF[m], 'Nationalities add -a for the feminine (español → española).')
  if (/or$/.test(m) && !COMPARATIVES.has(m)) return make(m + 'a', 'Adjectives in -or add -a for the feminine (trabajador → trabajadora).')
  if (/(ete|ote)$/.test(m)) return make(m.slice(0, -1) + 'a', '-e changes to -a for the feminine.')
  if (/[áíó]n$/.test(m) && !INVARIABLE_ON.has(m)) return make(dropLastAccent(m) + 'a', 'Add -a for the feminine; the written accent goes away.')
  if (/és$/.test(m) && !INVARIABLE_ON.has(m)) return make(dropLastAccent(m) + 'a', 'Add -a for the feminine (inglés → inglesa).')
  if (/e$/.test(m)) return make(m, 'Ends in -e: the same for masculine and feminine. Only the plural changes.')
  if (/a$/.test(m)) return make(m, 'Ends in -a: the same for masculine and feminine.')
  return make(m, 'Ends in a consonant: the same for masculine and feminine. Only the plural changes.')
}

// ─── Verbs ──────────────────────────────────────────────────────────────────────────────────────────────────

export interface VerbForm {
  /** me / te / se … for reflexive verbs. */
  pronoun?: string
  /** The form split around the part that isn't regular (highlighted): pre + odd + post. */
  pre: string
  odd: string
  post: string
}

export interface VerbInfo {
  conj: Conjugation
  regular: boolean
  /** Short label: "Regular -ar verb", "Irregular · shoe verb e → ie". */
  label: string
  /** One-line explanation. */
  why: string
  forms: VerbForm[]
  gustar: boolean
  /** Words after the verb in a phrase: tener ‹hambre›. */
  rest?: string
}

const MODEL = { ar: 'hablar', er: 'comer', ir: 'vivir' } as const
const ENDINGS = { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] }

/** Splits a form around what differs from the regular one: p‹ie›nso, ten‹g›o, cono‹z›co (all of it for ser, ir…). */
function splitOdd(actual: string, regular: string, whole: boolean): Omit<VerbForm, 'pronoun'> {
  if (actual === regular) return { pre: actual, odd: '', post: '' }
  if (whole) return { pre: '', odd: actual, post: '' }
  let a = 0
  while (a < actual.length && a < regular.length && actual[a] === regular[a]) a++
  let b = 0
  while (b < actual.length - a && b < regular.length - a && actual[actual.length - 1 - b] === regular[regular.length - 1 - b]) b++
  let pre = actual.slice(0, a)
  let odd = actual.slice(a, actual.length - b)
  let post = actual.slice(actual.length - b)
  // Show a new diphthong as one change: p‹ie›nso and j‹ue›go, not p‹i›enso and ju‹e›go.
  if (/^[iu]$/.test(odd) && post.startsWith('e')) {
    odd += 'e'
    post = post.slice(1)
  } else if (odd === 'e' && /[iu]$/.test(pre)) {
    odd = pre.slice(-1) + odd
    pre = pre.slice(0, -1)
  }
  return { pre, odd, post }
}

export function verbInfo(phrase: string): VerbInfo | undefined {
  const [first, ...restWords] = phrase.trim().split(/\s+/)
  const conj = conjugate(first)
  if (!conj) return undefined
  const base = conj.reflexive ? conj.infinitive.slice(0, -2) : conj.infinitive
  const ending = (base.endsWith('ír') ? 'ir' : base.slice(-2)) as 'ar' | 'er' | 'ir'
  const stem = base.slice(0, -2)
  const forms = conj.forms.map((f, i) => {
    const [pronoun, verb] = conj.reflexive ? [f.split(' ')[0], f.split(' ').slice(1).join(' ')] : [undefined, f]
    return { pronoun, ...splitOdd(verb, stem + ENDINGS[ending][i], conj.quirk === 'table') }
  })
  const odd = forms.filter((f) => f.odd).length
  let label: string
  let why = conj.rule
  let regular = false
  switch (conj.group) {
    case 'regular':
      regular = true
      label = `Regular -${ending} verb`
      why = `Regular: like ${MODEL[ending]}. Take off -${ending}, add ${ENDINGS[ending].join(', ')}.`
      break
    case 'stem': {
      const [from, to] = (conj.stem ?? 'e-ie').split('-')
      label = `Irregular · shoe verb ${from} → ${to}`
      break
    }
    case 'zco':
      label = 'Irregular in yo (-zco)'
      break
    case 'go':
      label = 'Irregular in yo (-go)'
      break
    default:
      if (conj.quirk === 'spelling') {
        regular = true
        label = 'Regular, with a spelling change'
      } else if (conj.quirk === 'uir') label = 'Irregular · adds y'
      else if (conj.quirk === 'accent') label = 'Written accent on the stem'
      else label = 'Irregular · learn it by heart'
  }
  if (conj.reflexive) label += ' · reflexive'
  return {
    conj,
    regular: regular && odd <= 1,
    label,
    why,
    forms,
    gustar: GUSTAR_LIKE.has(base),
    rest: restWords.length ? restWords.join(' ') : undefined,
  }
}

// ─── Everything about a word ───────────────────────────────────────────────────────────────────────────────

export interface WordInfo {
  type: WordType
  noun?: NounInfo
  adjective?: AdjectiveInfo
  verb?: VerbInfo
  /** Extra notes: "Also a noun: la mañana = the morning." */
  notes: string[]
}

/** Determiners that change like adjectives. */
const DETERMINERS: Record<string, [string, string, string, string]> = {
  este: ['este', 'esta', 'estos', 'estas'],
  ese: ['ese', 'esa', 'esos', 'esas'],
  aquel: ['aquel', 'aquella', 'aquellos', 'aquellas'],
  mi: ['mi', 'mi', 'mis', 'mis'],
  tu: ['tu', 'tu', 'tus', 'tus'],
  su: ['su', 'su', 'sus', 'sus'],
  nuestro: ['nuestro', 'nuestra', 'nuestros', 'nuestras'],
  vuestro: ['vuestro', 'vuestra', 'vuestros', 'vuestras'],
  mucho: ['mucho', 'mucha', 'muchos', 'muchas'],
  poco: ['poco', 'poca', 'pocos', 'pocas'],
  todo: ['todo', 'toda', 'todos', 'todas'],
  otro: ['otro', 'otra', 'otros', 'otras'],
  alguno: ['alguno', 'alguna', 'algunos', 'algunas'],
  ninguno: ['ninguno', 'ninguna', 'ningunos', 'ningunas'],
  cuánto: ['cuánto', 'cuánta', 'cuántos', 'cuántas'],
}

export function analyze(e: Pick<Entry, 'spanish' | 'type' | 'gender' | 'article' | 'feminine' | 'plural'>): WordInfo {
  const w = lower(e.spanish)
  const info: WordInfo = { type: e.type, notes: [] }
  if (ALSO[w]) info.notes.push(ALSO[w])
  switch (e.type) {
    case 'noun':
      info.noun = nounInfo(e)
      break
    case 'adjective':
      info.adjective = adjectiveInfo(e.spanish, e.feminine)
      if (info.adjective.short) {
        info.notes.push(
          info.adjective.short === 'gran'
            ? 'Before a singular noun it becomes gran: un gran día, una gran idea.'
            : `Before a masculine singular noun it becomes ${info.adjective.short}: un ${info.adjective.short} día.`,
        )
      }
      break
    case 'verb':
    case 'expression':
      info.verb = verbInfo(e.spanish)
      if (info.verb?.gustar) info.notes.push('Used like gustar: me gusta, te gusta, le gusta… (the thing you like is the subject).')
      else if (info.verb?.conj.reflexive) {
        const yo = info.verb.forms[0]
        info.notes.push(`Reflexive: me, te, se, nos, os, se go before the verb (yo ${yo.pronoun} ${yo.pre + yo.odd + yo.post}).`)
      }
      break
    case 'adverb':
      info.notes.push('Adverbs never change: no gender, no plural.')
      break
    case 'other': {
      const d = DETERMINERS[w]
      if (d) info.adjective = { ms: d[0], fs: d[1], mp: d[2], fp: d[3], sameForBoth: d[0] === d[1], why: 'It agrees with the noun that follows.' }
      break
    }
  }
  return info
}

/** What an example sentence must contain: one of `forms`, plus every word in `also` (for phrases). */
export interface ExampleQuery {
  forms: string[]
  also: string[]
}

const tokens = (s: string) => lower(s).match(/[a-záéíóúüñ]+/g) ?? []

/** The forms to look for in example sentences: casa → casa, casas; hablar → hablar, hablo, hablas… */
export function exampleQuery(e: Pick<Entry, 'spanish' | 'type' | 'gender' | 'article' | 'feminine' | 'plural'>): ExampleQuery {
  const words = tokens(e.spanish)
  const first = words[0]
  if (!first) return { forms: [], also: [] }
  const info = analyze(e)
  if (info.verb) {
    const verbForms = info.verb.forms.map((f) => f.pre + f.odd + f.post)
    const inf = info.verb.conj.infinitive
    const forms = [...new Set([inf, inf.replace(/se$/, ''), ...verbForms].filter((f) => !f.includes(' ')))]
    return { forms, also: info.verb.rest ? tokens(info.verb.rest) : [] }
  }
  if (words.length > 1) return { forms: [first], also: words.slice(1) }
  const forms = new Set([first])
  if (info.noun) {
    const n = info.noun
    const pl = n.plural?.def.split(' ').at(-1)
    if (pl) forms.add(pl)
    if (n.feminine) {
      forms.add(lower(n.feminine))
      forms.add(pluralOf(n.feminine).plural)
    }
  }
  if (info.adjective) for (const f of [info.adjective.fs, info.adjective.mp, info.adjective.fp]) forms.add(f)
  return { forms: [...forms], also: [] }
}

/** One short line for lists, the Add form and the back of a flashcard: "la casa → las casas", "Regular -ar verb · yo escucho". */
export function summaryLine(info: WordInfo): string {
  if (info.noun) {
    const n = info.noun
    if (n.pluralOnly) return n.plural?.def ?? ''
    if (n.uncountable || !n.plural) return `${n.singular.def} · usually no plural`
    return `${n.singular.def} → ${n.plural.def}`
  }
  if (info.verb) {
    const f = info.verb.forms[0]
    const yo = [f.pronoun, f.pre + f.odd + f.post, info.verb.rest].filter(Boolean).join(' ')
    return `${info.verb.label} · yo ${yo}`
  }
  if (info.adjective) {
    const a = info.adjective
    return a.sameForBoth ? `${a.ms} → ${a.mp}` : `${a.ms} · ${a.fs} · ${a.mp} · ${a.fp}`
  }
  if (info.type === 'adverb') return 'Never changes'
  return ''
}
