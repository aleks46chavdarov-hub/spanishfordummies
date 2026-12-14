/**
 * Words the learner marked in red or yellow (red pen, red text, yellow highlighter) are the words to learn.
 * These helpers find them in a Word file or in what the photo reader saw, and keep a whole line when it is
 * already a "word - translation" pair, so the translation comes along.
 */
import type { DocBlock, DocxDocument } from './docx'
import { SEP } from './parseList'

export type Mark = 'red' | 'yellow'

/** Red, orange or yellow by hue (pinkish red too). Black, grey, blue, green… are not marks. */
export function markOf(hex: string | undefined): Mark | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return undefined
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d < 0.25 || l < 0.2) return undefined // greys, black, very dark colours
  const s = d / (1 - Math.abs(2 * l - 1))
  if (s < 0.45) return undefined
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  if (h < 0) h += 360
  if (h >= 335 || h < 25) return 'red'
  if (h >= 25 && h < 70) return 'yellow'
  return undefined
}

export interface Segment {
  text: string
  marked: boolean
}

/**
 * One line of text with its marked parts → the items to add. A marked line that is already a pair
 * ("la casa - къща") is kept whole; otherwise each marked stretch is one word or phrase.
 */
export function markedItems(line: Segment[]): string[] {
  if (!line.some((s) => s.marked && s.text.trim())) return []
  const whole = line.map((s) => s.text).join('').replace(/\s+/g, ' ').trim()
  const parts = whole.split(SEP).filter((p) => p.trim())
  if (parts.length >= 2) return [whole]
  const out: string[] = []
  let cur = ''
  for (const s of line) {
    if (s.marked) cur += s.text
    else if (/^\s*$/.test(s.text) && cur) cur += s.text // a space between two marked words
    else {
      if (cur.trim()) out.push(cur)
      cur = ''
    }
  }
  if (cur.trim()) out.push(cur)
  return out.map((t) => t.replace(/\s+/g, ' ').replace(/^[\s.,;:·•*()"'«»¿¡!?-]+|[\s.,;:·•*()"'«»-]+$/gu, '').trim()).filter((t) => /\p{L}/u.test(t))
}

/** The marked words and lines in a Word file, in reading order, without repeats. */
export function markedInDocx(doc: DocxDocument): string[] {
  const out: string[] = []
  const walk = (blocks: DocBlock[]) => {
    for (const b of blocks) {
      if (b.t === 'box') walk(b.blocks)
      else if (b.t === 'table') {
        for (const row of b.rows) {
          // A row with a mark in it is a pair or a word: "la casa | къща".
          const cells = row.cells.map((c) => segmentsOf(c.blocks))
          if (cells.some((c) => c.some((s) => s.marked && s.text.trim()))) {
            const texts = cells.map((c) => c.map((s) => s.text).join('').replace(/\s+/g, ' ').trim()).filter(Boolean)
            const markedCells = cells.filter((c) => c.some((s) => s.marked && s.text.trim()))
            if (texts.length >= 2 && markedCells.length) out.push(texts.join(' | '))
            else for (const c of markedCells) out.push(...markedItems(c))
          }
        }
      } else {
        let line: Segment[] = []
        for (const i of b.inlines) {
          if ('br' in i) {
            out.push(...markedItems(line))
            line = []
          } else if ('text' in i) line.push({ text: i.text, marked: !!(markOf(i.color) || markOf(i.bg)) })
        }
        out.push(...markedItems(line))
      }
    }
  }
  walk(doc.blocks)
  return unique(out)
}

/** All the text of a table cell as one line of segments. */
function segmentsOf(blocks: DocBlock[]): Segment[] {
  const out: Segment[] = []
  for (const b of blocks) {
    if (b.t === 'p') {
      for (const i of b.inlines) {
        if ('text' in i) out.push({ text: i.text, marked: !!(markOf(i.color) || markOf(i.bg)) })
        else if ('br' in i) out.push({ text: ' ', marked: false })
      }
      out.push({ text: ' ', marked: false })
    } else if (b.t === 'box') out.push(...segmentsOf(b.blocks))
  }
  return out
}

export function unique(items: string[]): string[] {
  const seen = new Set<string>()
  return items.filter((t) => {
    const k = t.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/** Pixel test for one word in a photo: yellow highlighter behind it, or red ink. */
export function pixelMark(data: Uint8ClampedArray): Mark | undefined {
  let n = 0
  let yellow = 0
  let red = 0
  let ink = 0
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    n++
    if (r > 170 && g > 150 && b < 150 && r - b > 60 && g - b > 50) yellow++
    else if (r > 110 && r - g > 55 && r - b > 45) red++
    else if (0.3 * r + 0.59 * g + 0.11 * b < 140) ink++
  }
  if (!n) return undefined
  if (yellow / n > 0.3) return 'yellow'
  if (red / n > 0.03 && red / (red + ink) > 0.45) return 'red'
  return undefined
}
