/** Spanish (Spain) numbers 0–999 999 and clock times, for the Numbers & time trainer. */
import { forgiveKeyboard } from './text'

const UNITS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve']
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']

function below100(n: number): string {
  if (n < 30) return UNITS[n]
  const t = Math.floor(n / 10)
  const u = n % 10
  return u ? `${TENS[t]} y ${UNITS[u]}` : TENS[t]
}

function below1000(n: number): string {
  if (n === 100) return 'cien'
  const h = Math.floor(n / 100)
  const rest = n % 100
  if (!h) return below100(rest)
  return rest ? `${HUNDREDS[h]} ${below100(rest)}` : HUNDREDS[h]
}

/** 21 → "veintiuno", 101 → "ciento uno", 2000 → "dos mil", 21000 → "veintiún mil". */
export function numberToSpanish(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) throw new Error('Out of range')
  if (n < 1000) return below1000(n)
  const k = Math.floor(n / 1000)
  const rest = n % 1000
  // Before "mil", uno shortens: veintiún mil, treinta y un mil (but just "mil" for 1000).
  const thousands = k === 1 ? 'mil' : `${below1000(k).replace(/uno$/, 'ún').replace(/ún$/, (m) => (k % 100 === 21 ? m : 'un'))} mil`
  return rest ? `${thousands} ${below1000(rest)}` : thousands
}

/** Lower-case, no punctuation or hyphens, single spaces. */
export function normalise(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[¿¡?!.,;:"“”'’-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '')

/** correct/accent/note count as right; almost and wrong don't. */
export type NumVerdict = 'correct' | 'accent' | 'note' | 'almost' | 'wrong'
export interface NumCheck {
  verdict: NumVerdict
  note?: string
}

export function checkNumberWords(input: string, n: number): NumCheck {
  return forgiveKeyboard(input, (s) => wordsLatin(s, n))
}

function wordsLatin(input: string, n: number): NumCheck {
  const a = normalise(input)
  const expected = numberToSpanish(n)
  if (!a) return { verdict: 'wrong' }
  if (a === expected) return { verdict: 'correct' }
  if (fold(a) === fold(expected)) return { verdict: 'accent', note: `Mind the accent: ${expected}` }
  // Old spellings, still understood: diez y seis, veinte y uno.
  if (fold(a.replace(/\b(diez|veinte) y /g, (_, t) => (t === 'diez' ? 'dieci' : 'veinti'))) === fold(expected)) {
    return { verdict: 'note', note: `Today it's written as one word: ${expected}` }
  }
  return { verdict: 'wrong' }
}

export function checkNumberDigits(input: string, n: number): NumCheck {
  const digits = input.replace(/[\s.,]/g, '')
  return { verdict: /^\d+$/.test(digits) && Number(digits) === n ? 'correct' : 'wrong' }
}

/** Spain-style 4-digit numbers have no separator; 5+ digits use a space: 4312, 12 000. */
export function formatNumber(n: number): string {
  const s = String(n)
  return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

// ── Time ─────────────────────────────────────────────────────────────

const HOUR_WORDS = ['doce', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once']
const MINUTE_WORDS: Record<number, string> = { 5: 'cinco', 10: 'diez', 15: 'cuarto', 20: 'veinte', 25: 'veinticinco', 30: 'media' }

/** The part of the day said after the time in Spain. */
export function dayParts(h24: number): string[] {
  if (h24 >= 1 && h24 <= 5) return ['de la madrugada', 'de la noche']
  if (h24 >= 6 && h24 <= 11) return ['de la mañana']
  if (h24 === 12) return ['del mediodía']
  if (h24 >= 13 && h24 <= 14) return ['del mediodía', 'de la tarde']
  if (h24 >= 15 && h24 <= 20) return ['de la tarde']
  return ['de la noche']
}

/** 16:45 → "Son las cinco menos cuarto" (+ "de la tarde"). Minutes in steps of 5. */
export function timeToSpanish(h24: number, m: number): { text: string; dayPart: string } {
  const past = m <= 30
  const hour = (past ? h24 : h24 + 1) % 12
  const hourWords = hour === 1 ? 'la una' : `las ${HOUR_WORDS[hour]}`
  const verb = hour === 1 ? 'Es' : 'Son'
  const minutes = m === 0 ? '' : past ? ` y ${MINUTE_WORDS[m]}` : ` menos ${MINUTE_WORDS[60 - m]}`
  return { text: `${verb} ${hourWords}${minutes}`, dayPart: dayParts(h24)[0] }
}

/** Accepts "Son las cinco menos cuarto", "las cinco menos cuarto de la tarde", "y quince"/"y treinta" (with a note). */
export function checkTime(input: string, h24: number, m: number): NumCheck {
  return forgiveKeyboard(input, (s) => timeLatin(s, h24, m))
}

function timeLatin(input: string, h24: number, m: number): NumCheck {
  const { text } = timeToSpanish(h24, m)
  const expected = normalise(text)
  let a = normalise(input)
  if (!a) return { verdict: 'wrong' }
  // Optional endings: "de la tarde", "en punto" (accents optional; folding keeps the length of NFC text).
  for (const part of [...dayParts(h24), 'en punto', ...dayParts(h24)]) {
    if (fold(a).endsWith(` ${fold(part)}`)) a = a.slice(0, a.length - part.length).trim()
  }
  const withVerb = /^(es|son) /.test(a) ? a : `${expected.split(' ')[0]} ${a}`
  if (withVerb === expected) return { verdict: 'correct' }
  if (fold(withVerb) === fold(expected)) return { verdict: 'accent', note: `Mind the accent: ${text}` }
  const digital = withVerb.replace(/ y quince$/, ' y cuarto').replace(/ y treinta$/, ' y media').replace(/ menos quince$/, ' menos cuarto')
  if (fold(digital) === fold(expected)) return { verdict: 'note', note: `Correct! In Spain people usually say: ${text}` }
  if (/^(es|son) /.test(a) && fold(a.slice(a.indexOf(' ') + 1)) === fold(expected.slice(expected.indexOf(' ') + 1))) {
    return { verdict: 'almost', note: `Almost: ${hour1(h24, m) ? 'with one o’clock it’s “Es la una”' : 'it’s “Son las…”'}. ${text}` }
  }
  return { verdict: 'wrong' }
}

const hour1 = (h24: number, m: number) => ((m <= 30 ? h24 : h24 + 1) % 12) === 1
