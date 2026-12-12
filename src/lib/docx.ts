/**
 * Word documents (.docx), read on the phone: no library, no server.
 * A .docx is a zip of XML files. Its text and look (headings, bold, colours, highlights, lists, tables, pictures,
 * links, text boxes) become a small document model that the app draws with React — never raw HTML, so nothing
 * inside a file can run code. Colours are kept only as #rrggbb, links only when they are http(s) or mailto.
 */
import { unzipBytes } from './fileImport'

export interface DocRun {
  text: string
  b?: boolean
  i?: boolean
  u?: boolean
  strike?: boolean
  sup?: boolean
  sub?: boolean
  caps?: boolean
  smallCaps?: boolean
  /** Text colour, #rrggbb. */
  color?: string
  /** Highlight or shading behind the text, #rrggbb. */
  bg?: string
  /** Size compared with the document's body text (1 = same). */
  size?: number
  /** A safe web link (http, https or mailto). */
  href?: string
}

export interface DocImage {
  /** Key in DocxDocument.images. */
  img: string
  alt: string
  /** Width in CSS pixels, as placed in the document. */
  width?: number
}

export type DocInline = DocRun | { br: true } | DocImage

export interface DocParagraph {
  t: 'p'
  heading?: 1 | 2 | 3 | 4
  subtitle?: boolean
  quote?: boolean
  align?: 'center' | 'right' | 'justify'
  list?: { level: number; marker: string; ordered: boolean }
  /** Paragraph shading, #rrggbb. */
  bg?: string
  /** Left indent in em (only for paragraphs that aren't list items). */
  indent?: number
  inlines: DocInline[]
}

export interface DocCell {
  blocks: DocBlock[]
  colSpan?: number
  rowSpan?: number
  bg?: string
}

export interface DocTable {
  t: 'table'
  rows: { cells: DocCell[]; header?: boolean }[]
}

/** The text of a text box (a framed note in the document). */
export interface DocBox {
  t: 'box'
  blocks: DocBlock[]
}

export type DocBlock = DocParagraph | DocTable | DocBox

export interface DocxDocument {
  blocks: DocBlock[]
  /** Pictures by key, shown with object URLs. */
  images: Map<string, Blob>
  /** The headings, for the contents list. `index` is the heading's position in `blocks`. */
  outline: { level: number; text: string; index: number }[]
  /** All the text, for search. */
  text: string
}

export class DocxError extends Error {
  constructor() {
    super('Couldn’t read this Word file. In Word or Pages, save it again as .docx (or as PDF) and try once more.')
    this.name = 'DocxError'
  }
}

// ---------- small XML helpers (prefixes are ignored: Word always uses w:, but nothing depends on it) ----------

const kids = (el: Element | null | undefined, name?: string): Element[] =>
  el ? [...el.children].filter((c) => !name || c.localName === name) : []
const kid = (el: Element | null | undefined, name: string): Element | null => kids(el, name)[0] ?? null
const all = (el: Document | Element | null | undefined, name: string): Element[] => (el ? [...el.getElementsByTagNameNS('*', name)] : [])

function attr(el: Element | null | undefined, name: string): string | null {
  if (!el) return null
  for (const a of el.attributes) if (a.localName === name) return a.value
  return null
}
const val = (el: Element | null | undefined) => attr(el, 'val')
/** The relationship id of an element (r:id / r:embed), not a plain id attribute next to it. */
function rid(el: Element | null | undefined, name = 'id'): string {
  if (!el) return ''
  let plain = ''
  for (const a of el.attributes) {
    if (a.localName !== name) continue
    if (a.namespaceURI?.endsWith('/relationships') || a.prefix) return a.value
    plain = a.value
  }
  return plain
}
const int = (s: string | null | undefined): number | undefined => {
  const n = s == null ? NaN : parseInt(s, 10)
  return Number.isFinite(n) ? n : undefined
}

/** True when `el` sits inside an element called `name`, below `stop`. */
function inside(el: Element, name: string, stop: Element): boolean {
  for (let p = el.parentElement; p && p !== stop; p = p.parentElement) if (p.localName === name) return true
  return false
}

/** A colour as #rrggbb; '' for "automatic" (no colour); undefined when missing or odd. */
function colour(v: string | null): string | undefined {
  if (!v) return undefined
  if (/^auto$/i.test(v)) return ''
  return /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : undefined
}

const HIGHLIGHT: Record<string, string> = {
  yellow: '#ffff00',
  green: '#00ff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  blue: '#0000ff',
  red: '#ff0000',
  darkBlue: '#000080',
  darkCyan: '#008080',
  darkGreen: '#008000',
  darkMagenta: '#800080',
  darkRed: '#800000',
  darkYellow: '#808000',
  darkGray: '#808080',
  lightGray: '#c0c0c0',
  black: '#000000',
  white: '#ffffff',
}

export const SAFE_URL = /^(https?:\/\/|mailto:)/i

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  tif: 'image/tiff',
  tiff: 'image/tiff',
}

// ---------- parts, relationships, styles, numbering ----------

interface Rel {
  type: string
  target: string
  external: boolean
}

function resolvePath(dir: string, target: string): string {
  let t = target
  try {
    t = decodeURIComponent(target)
  } catch {
    // keep it as it is
  }
  const parts = (t.startsWith('/') ? t.slice(1) : dir + t).split('/')
  const out: string[] = []
  for (const p of parts) {
    if (p === '..') out.pop()
    else if (p && p !== '.') out.push(p)
  }
  return out.join('/')
}

function readRels(doc: Document | null, dir: string): Map<string, Rel> {
  const rels = new Map<string, Rel>()
  for (const r of all(doc, 'Relationship')) {
    const id = attr(r, 'Id')
    const target = attr(r, 'Target')
    if (!id || !target) continue
    const external = attr(r, 'TargetMode') === 'External'
    rels.set(id, { type: attr(r, 'Type') ?? '', target: external ? target : resolvePath(dir, target), external })
  }
  return rels
}

/** Run look, while reading. `sz` is in half-points; '' colours mean "automatic". */
interface Look {
  b?: boolean
  i?: boolean
  u?: boolean
  strike?: boolean
  sup?: boolean
  sub?: boolean
  caps?: boolean
  smallCaps?: boolean
  hidden?: boolean
  color?: string
  bg?: string
  sz?: number
}

interface Style {
  name: string
  basedOn?: string
  heading?: number
  kind?: 'title' | 'subtitle' | 'quote'
  numId?: string
  ilvl?: number
  look: Look
}

function onOff(el: Element | null): boolean | undefined {
  if (!el) return undefined
  const v = val(el)
  return v == null || !/^(0|false|off|none)$/i.test(v)
}

function readLook(rPr: Element | null): Look {
  const look: Look = {}
  if (!rPr) return look
  const set = <K extends keyof Look>(k: K, v: Look[K] | undefined) => {
    if (v !== undefined) look[k] = v
  }
  set('b', onOff(kid(rPr, 'b')))
  set('i', onOff(kid(rPr, 'i')))
  const u = kid(rPr, 'u')
  if (u) look.u = (val(u) ?? 'single') !== 'none'
  set('strike', onOff(kid(rPr, 'strike')) ?? onOff(kid(rPr, 'dstrike')))
  set('caps', onOff(kid(rPr, 'caps')))
  set('smallCaps', onOff(kid(rPr, 'smallCaps')))
  set('hidden', onOff(kid(rPr, 'vanish')))
  const va = val(kid(rPr, 'vertAlign'))
  if (va) {
    look.sup = va === 'superscript'
    look.sub = va === 'subscript'
  }
  set('color', colour(val(kid(rPr, 'color'))))
  const hl = val(kid(rPr, 'highlight'))
  if (hl) look.bg = HIGHLIGHT[hl] ?? ''
  else set('bg', colour(attr(kid(rPr, 'shd'), 'fill')))
  set('sz', int(val(kid(rPr, 'sz'))))
  return look
}

/** A table design's look for one part of a table: the whole table, the header row, odd rows… */
interface TablePart {
  look: Look
  bg?: string
}

/** A table design (Word's "Table Styles"), by part: wholeTable, firstRow, lastRow, firstCol, lastCol, band1Horz… */
interface TableStyle {
  basedOn?: string
  parts: Map<string, TablePart>
}

function tablePart(el: Element): TablePart {
  const part: TablePart = { look: readLook(kid(el, 'rPr')) }
  const bg = colour(attr(kid(kid(el, 'tcPr'), 'shd'), 'fill'))
  if (bg) part.bg = bg
  return part
}

function readStyles(doc: Document | null) {
  const styles = new Map<string, Style>()
  const tableStyles = new Map<string, TableStyle>()
  let defaultPara: string | undefined
  for (const s of all(doc, 'style')) {
    const id = attr(s, 'styleId')
    if (!id) continue
    if (attr(s, 'type') === 'table') {
      const parts = new Map<string, TablePart>([['wholeTable', tablePart(s)]])
      for (const c of kids(s, 'tblStylePr')) {
        const type = attr(c, 'type')
        if (type) parts.set(type, tablePart(c))
      }
      tableStyles.set(id, { basedOn: val(kid(s, 'basedOn')) ?? undefined, parts })
      continue
    }
    const name = (val(kid(s, 'name')) ?? id).toLowerCase()
    const pPr = kid(s, 'pPr')
    const outline = int(val(kid(pPr, 'outlineLvl')))
    const numPr = kid(pPr, 'numPr')
    const heading = /^heading\s*(\d)$/.exec(name)
    styles.set(id, {
      name,
      basedOn: val(kid(s, 'basedOn')) ?? undefined,
      heading: heading ? Number(heading[1]) : outline !== undefined && outline < 9 ? outline + 1 : undefined,
      kind: name === 'title' ? 'title' : name === 'subtitle' ? 'subtitle' : /quote/.test(name) ? 'quote' : undefined,
      numId: val(kid(numPr, 'numId')) ?? undefined,
      ilvl: int(val(kid(numPr, 'ilvl'))),
      look: readLook(kid(s, 'rPr')),
    })
    if (attr(s, 'type') === 'paragraph' && /^(1|true|on)$/i.test(attr(s, 'default') ?? '')) defaultPara = id
  }
  const baseSz = int(val(all(all(doc, 'rPrDefault')[0], 'sz')[0])) ?? 22
  return { styles, tableStyles, defaultPara, baseSz }
}

/** A table design with the designs it's based on folded in. */
function tableParts(styles: Map<string, TableStyle>, id: string | null | undefined): Map<string, TablePart> {
  const list: TableStyle[] = []
  for (let cur = id ?? undefined, n = 0; cur && n < 12; n++) {
    const s = styles.get(cur)
    if (!s || list.includes(s)) break
    list.push(s)
    cur = s.basedOn
  }
  const out = new Map<string, TablePart>()
  for (const s of list.reverse()) {
    for (const [k, p] of s.parts) {
      const prev = out.get(k)
      out.set(k, { look: { ...prev?.look, ...p.look }, bg: p.bg ?? prev?.bg })
    }
  }
  return out
}

/** Which parts of its design a table uses ("Header row", "Banded rows"… in Word). Word's default: header row, first column, banded rows. */
function tableLook(tblPr: Element | null) {
  const el = kid(tblPr, 'tblLook')
  const bits = parseInt(val(el) ?? '', 16)
  const flag = (name: string, bit: number, dflt: boolean) => {
    const a = attr(el, name)
    if (a != null) return /^(1|true|on)$/i.test(a)
    return Number.isNaN(bits) ? dflt : (bits & bit) !== 0
  }
  return {
    firstRow: flag('firstRow', 0x20, true),
    lastRow: flag('lastRow', 0x40, false),
    firstCol: flag('firstColumn', 0x80, true),
    lastCol: flag('lastColumn', 0x100, false),
    hBand: !flag('noHBand', 0x200, false),
    vBand: !flag('noVBand', 0x400, true),
  }
}

function chain(styles: Map<string, Style>, id: string | null | undefined): Style[] {
  const out: Style[] = []
  for (let cur = id ?? undefined, n = 0; cur && n < 12; n++) {
    const s = styles.get(cur)
    if (!s || out.includes(s)) break
    out.push(s)
    cur = s.basedOn
  }
  return out
}

/** A style chain's look: the base style first, the style itself last. */
const chainLook = (c: Style[]): Look => Object.assign({}, ...[...c].reverse().map((s) => s.look))

interface Level {
  fmt: string
  text: string
  start: number
  font?: string
}

function readNumbering(doc: Document | null) {
  const abstract = new Map<string, Map<number, Level>>()
  for (const a of all(doc, 'abstractNum')) {
    const levels = new Map<number, Level>()
    for (const l of kids(a, 'lvl')) {
      levels.set(int(attr(l, 'ilvl')) ?? 0, {
        fmt: val(kid(l, 'numFmt')) ?? 'decimal',
        text: val(kid(l, 'lvlText')) ?? '',
        start: int(val(kid(l, 'start'))) ?? 1,
        font: attr(kid(kid(l, 'rPr'), 'rFonts'), 'ascii') ?? undefined,
      })
    }
    abstract.set(attr(a, 'abstractNumId') ?? '', levels)
  }
  const nums = new Map<string, { levels?: Map<number, Level>; starts: Map<number, number> }>()
  for (const n of kids(doc?.documentElement, 'num')) {
    const starts = new Map<number, number>()
    for (const o of kids(n, 'lvlOverride')) {
      const s = int(val(kid(o, 'startOverride')))
      if (s !== undefined) starts.set(int(attr(o, 'ilvl')) ?? 0, s)
    }
    nums.set(attr(n, 'numId') ?? '', { levels: abstract.get(val(kid(n, 'abstractNumId')) ?? ''), starts })
  }
  return nums
}

// Bullets drawn with symbol fonts: the character only makes sense in that font.
const WINGDINGS: Record<string, string> = { '§': '▪', 'Ø': '➢', 'ü': '✓', 'v': '❖', 'q': '❑', 'n': '■', 'l': '●', 'è': '➔', 'à': '➔', 'Ÿ': '•', '¨': '◻', 'o': '◻' }
const PUA: Record<number, string> = { 0xf0b7: '•', 0xf0a7: '▪', 0xf0d8: '➢', 0xf0fc: '✓', 0xf0fb: '✗', 0xf076: '❖', 0xf06e: '■', 0xf06c: '●', 0xf0e0: '➔', 0xf0e8: '➔', 0xf0a8: '◆', 0xf09f: '•', 0xf02d: '–' }

function bulletChar(text: string, font?: string): string {
  const ch = text.trim()
  if (!ch) return '•'
  const code = ch.codePointAt(0)!
  if (code >= 0xf000 && code <= 0xf0ff) return PUA[code] ?? '•'
  if (font && /wingdings/i.test(font)) return WINGDINGS[ch] ?? '•'
  if (font && /symbol/i.test(font)) return '•'
  if (ch === 'o') return '◦'
  return ch
}

function symbolChar(code: number, font: string | null): string {
  if (code >= 0xf000 && code <= 0xf0ff) return PUA[code] ?? ''
  const ch = String.fromCharCode(code)
  if (font && /wingdings/i.test(font)) return WINGDINGS[ch] ?? ''
  return font && /symbol/i.test(font) ? '' : ch
}

function letters(n: number): string {
  if (n < 1) return String(n)
  return 'abcdefghijklmnopqrstuvwxyz'[(n - 1) % 26].repeat(Math.floor((n - 1) / 26) + 1)
}

function roman(n: number): string {
  if (n < 1 || n > 3999) return String(n)
  const map: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]
  let out = ''
  for (const [v, s] of map) {
    while (n >= v) {
      out += s
      n -= v
    }
  }
  return out
}

function formatCount(n: number, fmt: string): string {
  switch (fmt) {
    case 'lowerLetter':
      return letters(n)
    case 'upperLetter':
      return letters(n).toUpperCase()
    case 'lowerRoman':
      return roman(n)
    case 'upperRoman':
      return roman(n).toUpperCase()
    case 'decimalZero':
      return n < 10 ? `0${n}` : String(n)
    default:
      return String(n)
  }
}

// ---------- the walk ----------

interface Ctx {
  rels: Map<string, Rel>
  styles: Map<string, Style>
  tableStyles: Map<string, TableStyle>
  /** Inside a table: the look its design gives the current cell (a bold, white header row…). */
  cellLook?: Look
  defaultPara?: string
  baseSz: number
  nums: ReturnType<typeof readNumbering>
  counters: Map<string, number[]>
  /** Complex fields (page numbers, contents…): 'code' parts are hidden, 'result' parts shown. */
  fields: ('code' | 'result')[]
  media: Set<string>
}

/** While reading, runs keep their size in half-points; it becomes a relative size at the end. */
type RawRun = DocRun & { sz?: number }

interface State {
  look: Look
  href?: string
}

function listFor(ctx: Ctx, numId: string, ilvl: number): DocParagraph['list'] | undefined {
  const num = ctx.nums.get(numId)
  if (!num) return undefined
  const level = (i: number): Level => num.levels?.get(i) ?? { fmt: 'bullet', text: '•', start: 1 }
  const start = (i: number) => num.starts.get(i) ?? level(i).start
  let c = ctx.counters.get(numId)
  if (!c) {
    c = Array.from({ length: 9 }, (_, i) => start(i) - 1)
    ctx.counters.set(numId, c)
  }
  const l = Math.min(Math.max(ilvl, 0), 8)
  c[l]++
  for (let i = l + 1; i < 9; i++) c[i] = start(i) - 1
  const lvl = level(l)
  if (lvl.fmt === 'bullet') return { level: l, marker: bulletChar(lvl.text, lvl.font), ordered: false }
  if (lvl.fmt === 'none') return { level: l, marker: '', ordered: false }
  const marker = lvl.text.replace(/%(\d)/g, (_, d: string) => {
    const i = Math.min(Number(d) - 1, 8)
    return formatCount(i < l ? Math.max(c![i], start(i)) : c![i], level(i).fmt)
  })
  return { level: l, marker, ordered: true }
}

function addText(out: DocInline[], text: string, look: Look, href?: string) {
  if (!text) return
  const r: RawRun = { text }
  if (look.b) r.b = true
  if (look.i) r.i = true
  if (look.u) r.u = true
  if (look.strike) r.strike = true
  if (look.sup) r.sup = true
  if (look.sub) r.sub = true
  if (look.caps) r.caps = true
  if (look.smallCaps) r.smallCaps = true
  if (look.color) r.color = look.color
  if (look.bg) r.bg = look.bg
  if (look.sz) r.sz = look.sz
  if (href) r.href = href
  out.push(r)
}

function addImage(ctx: Ctx, out: DocInline[], rel: Rel | undefined, alt: string, width?: number) {
  if (!rel || rel.external) return
  const ext = rel.target.split('.').pop()?.toLowerCase() ?? ''
  if (!IMAGE_TYPES[ext]) return // EMF/WMF pictures can't be shown in a browser
  ctx.media.add(rel.target)
  out.push({ img: rel.target, alt, width: width && width > 4 ? Math.round(width) : undefined })
}

/** A drawing: its pictures, plus the text of any text box in it. */
function drawing(d: Element, ctx: Ctx, out: DocInline[], boxes: DocBlock[][]) {
  const docPr = all(d, 'docPr')[0]
  const alt = attr(docPr, 'descr') || attr(docPr, 'title') || ''
  const blips = all(d, 'blip').filter((b) => !inside(b, 'txbxContent', d))
  const cx = int(attr(all(d, 'extent')[0], 'cx'))
  for (const b of blips) addImage(ctx, out, ctx.rels.get(rid(b, 'embed')), alt, blips.length === 1 && cx ? cx / 9525 : undefined)
  for (const box of all(d, 'txbxContent')) if (!inside(box, 'txbxContent', d)) boxes.push(blocks(box, ctx))
}

/** Older (VML) pictures and text boxes. */
function vml(p: Element, ctx: Ctx, out: DocInline[], boxes: DocBlock[][]) {
  for (const im of all(p, 'imagedata')) {
    if (inside(im, 'txbxContent', p)) continue
    const style = im.parentElement?.getAttribute('style') ?? ''
    const w = /width:\s*([\d.]+)pt/.exec(style)
    addImage(ctx, out, ctx.rels.get(rid(im)), attr(im, 'title') ?? '', w ? (parseFloat(w[1]) * 96) / 72 : undefined)
  }
  for (const box of all(p, 'txbxContent')) if (!inside(box, 'txbxContent', p)) boxes.push(blocks(box, ctx))
}

function run(r: Element, ctx: Ctx, st: State, out: DocInline[], boxes: DocBlock[][]) {
  const rPr = kid(r, 'rPr')
  const look: Look = { ...st.look, ...chainLook(chain(ctx.styles, val(kid(rPr, 'rStyle')))), ...readLook(rPr) }
  if (look.hidden) return
  const showing = () => !ctx.fields.includes('code')
  const visit = (el: Element) => {
    for (const c of el.children) {
      switch (c.localName) {
        case 'fldChar': {
          const t = attr(c, 'fldCharType')
          if (t === 'begin') ctx.fields.push('code')
          else if (t === 'separate' && ctx.fields.length) ctx.fields[ctx.fields.length - 1] = 'result'
          else if (t === 'end') ctx.fields.pop()
          break
        }
        case 't':
          if (showing()) addText(out, c.textContent ?? '', look, st.href)
          break
        case 'tab':
        case 'ptab':
          if (showing()) addText(out, '\t', look, st.href)
          break
        case 'br':
        case 'cr': {
          const type = attr(c, 'type')
          if (showing() && type !== 'page' && type !== 'column') out.push({ br: true })
          break
        }
        case 'noBreakHyphen':
          if (showing()) addText(out, '‑', look, st.href)
          break
        case 'sym': {
          const code = parseInt(attr(c, 'char') ?? '', 16)
          if (showing() && Number.isFinite(code)) addText(out, symbolChar(code, attr(c, 'font')), look, st.href)
          break
        }
        case 'drawing':
          if (showing()) drawing(c, ctx, out, boxes)
          break
        case 'pict':
        case 'object':
          if (showing()) vml(c, ctx, out, boxes)
          break
        case 'AlternateContent': {
          const pick = kid(c, 'Choice') ?? kid(c, 'Fallback')
          if (pick) visit(pick)
          break
        }
        default:
          break // rPr, instrText, delText, footnote marks, page-break markers…
      }
    }
  }
  visit(r)
}

function inlines(el: Element, ctx: Ctx, st: State, out: DocInline[], boxes: DocBlock[][]) {
  for (const c of el.children) {
    switch (c.localName) {
      case 'r':
        run(c, ctx, st, out, boxes)
        break
      case 'hyperlink': {
        const rel = ctx.rels.get(rid(c))
        const href = rel?.external && SAFE_URL.test(rel.target) ? rel.target : st.href
        inlines(c, ctx, { ...st, href }, out, boxes)
        break
      }
      case 'ins':
      case 'moveTo':
      case 'smartTag':
      case 'customXml':
      case 'fldSimple':
      case 'dir':
      case 'bdo':
        inlines(c, ctx, st, out, boxes)
        break
      case 'sdt': {
        const content = kid(c, 'sdtContent')
        if (content) inlines(content, ctx, st, out, boxes)
        break
      }
      case 'AlternateContent': {
        const pick = kid(c, 'Choice') ?? kid(c, 'Fallback')
        if (pick) inlines(pick, ctx, st, out, boxes)
        break
      }
      case 'oMath':
      case 'oMathPara': {
        const text = all(c, 't')
          .map((t) => t.textContent ?? '')
          .join('')
        if (!ctx.fields.includes('code')) addText(out, text, st.look, st.href)
        break
      }
      default:
        break // pPr, deleted text, bookmarks, comments, spelling marks…
    }
  }
}

function paragraph(p: Element, ctx: Ctx, out: DocBlock[]) {
  const pPr = kid(p, 'pPr')
  const styles = chain(ctx.styles, val(kid(pPr, 'pStyle')) ?? ctx.defaultPara)
  const named = styles.find((s) => s.heading || s.kind)
  const outline = int(val(kid(pPr, 'outlineLvl')))
  const level = outline !== undefined && outline < 9 ? outline + 1 : named?.heading
  const kind = named?.kind
  const para: DocParagraph = { t: 'p', inlines: [] }
  if (kind === 'title') para.heading = 1
  else if (kind === 'subtitle') para.subtitle = true
  else if (level) para.heading = Math.min(level, 4) as 1 | 2 | 3 | 4
  else if (kind === 'quote') para.quote = true

  const jc = val(kid(pPr, 'jc'))
  if (jc === 'center') para.align = 'center'
  else if (jc === 'right' || jc === 'end') para.align = 'right'
  else if (jc === 'both' || jc === 'distribute') para.align = 'justify'
  const shade = colour(attr(kid(pPr, 'shd'), 'fill'))
  if (shade) para.bg = shade

  const numPr = kid(pPr, 'numPr')
  let numId = val(kid(numPr, 'numId')) ?? undefined
  let ilvl = int(val(kid(numPr, 'ilvl')))
  if (numId === undefined) {
    const s = styles.find((x) => x.numId !== undefined)
    numId = s?.numId
    ilvl ??= s?.ilvl
  }
  // A numbered heading ("2. Ser y estar") keeps its number as text.
  const list = numId && numId !== '0' ? listFor(ctx, numId, ilvl ?? 0) : undefined
  if (list && !para.heading) para.list = list

  if (!para.list) {
    const ind = kid(pPr, 'ind')
    const left = int(attr(ind, 'left') ?? attr(ind, 'start'))
    if (left && left >= 360) para.indent = Math.min(Math.round((left / 240) * 2) / 2, 6)
  }

  // Headings get the app's own heading look; other paragraphs keep their style's look (a red "Trap" style…).
  const base: Look = para.heading || para.subtitle ? {} : { ...ctx.cellLook, ...chainLook(styles) }
  const boxes: DocBlock[][] = []
  // A field's hidden part never runs past the end of a paragraph (this keeps a damaged file readable).
  ctx.fields = ctx.fields.map(() => 'result')
  inlines(p, ctx, { look: { ...base, sz: base.sz ?? (para.heading ? undefined : ctx.baseSz) } }, para.inlines, boxes)
  if (list && para.heading && list.ordered && list.marker) para.inlines.unshift({ text: `${list.marker} ` })
  // A paragraph that only holds a text box shows just the box.
  const empty = !para.inlines.some((i) => !('text' in i) || i.text.trim())
  if (!(empty && boxes.length)) out.push(para)
  for (const b of boxes) if (b.length) out.push({ t: 'box', blocks: b })
}

function table(tbl: Element, ctx: Ctx): DocTable {
  const rows: DocTable['rows'] = []
  const tblPr = kid(tbl, 'tblPr')
  const parts = tableParts(ctx.tableStyles, val(kid(tblPr, 'tblStyle')))
  const look = tableLook(tblPr)
  // The cell that started a vertical merge, by grid column.
  const merging = new Map<number, DocCell>()
  const rowEls: Element[] = []
  const collectRows = (el: Element) => {
    for (const c of el.children) {
      if (c.localName === 'tr') rowEls.push(c)
      else if (c.localName === 'sdt') collectRows(kid(c, 'sdtContent') ?? c)
      else if (c.localName === 'customXml') collectRows(c)
    }
  }
  collectRows(tbl)
  const outer = ctx.cellLook
  for (const [r, tr] of rowEls.entries()) {
    const trPr = kid(tr, 'trPr')
    const cells: DocCell[] = []
    let col = int(val(kid(trPr, 'gridBefore'))) ?? 0
    if (col > 0) cells.push({ blocks: [], colSpan: col })
    const cellEls: Element[] = []
    const collectCells = (el: Element) => {
      for (const c of el.children) {
        if (c.localName === 'tc') cellEls.push(c)
        else if (c.localName === 'sdt') collectCells(kid(c, 'sdtContent') ?? c)
        else if (c.localName === 'customXml') collectCells(c)
      }
    }
    collectCells(tr)
    const width = col + cellEls.reduce((n, tc) => n + Math.max(1, int(val(kid(kid(tc, 'tcPr'), 'gridSpan'))) ?? 1), 0)
    for (const tc of cellEls) {
      const tcPr = kid(tc, 'tcPr')
      const span = Math.max(1, int(val(kid(tcPr, 'gridSpan'))) ?? 1)
      const vMerge = kid(tcPr, 'vMerge')
      const continues = vMerge && (val(vMerge) ?? 'continue') !== 'restart'
      const above = merging.get(col)
      if (continues && above) {
        above.rowSpan = (above.rowSpan ?? 1) + 1
      } else {
        const design = parts.size ? designFor(parts, look, r, rowEls.length, col, span, width) : undefined
        ctx.cellLook = design?.look
        const cell: DocCell = { blocks: blocks(tc, ctx) }
        ctx.cellLook = outer
        if (span > 1) cell.colSpan = span
        const bg = colour(attr(kid(tcPr, 'shd'), 'fill')) ?? design?.bg
        if (bg) cell.bg = bg
        cells.push(cell)
        if (vMerge) merging.set(col, cell)
        else merging.delete(col)
      }
      col += span
    }
    rows.push(onOff(kid(trPr, 'tblHeader')) ? { cells, header: true } : { cells })
  }
  // The header row: set to repeat on each page, styled as one by the table's design, or simply bold or shaded unlike the rest.
  if (rows.length > 1 && !rows.some((r) => r.header)) {
    const head = look.firstRow ? parts.get('firstRow') : undefined
    const designed = !!head && (!!head.look.b || !!head.look.color || !!head.bg)
    if (designed || looksLikeHeader(rows)) rows[0].header = true
  }
  return { t: 'table', rows }
}

/** The look a table's design gives one cell. Later parts win, as in Word: bands, then first/last column, then first/last row, then corners. */
function designFor(parts: Map<string, TablePart>, look: ReturnType<typeof tableLook>, r: number, rows: number, col: number, span: number, width: number): TablePart {
  const firstRow = look.firstRow && r === 0
  const lastRow = look.lastRow && r === rows - 1 && rows > 1
  const firstCol = look.firstCol && col === 0
  const lastCol = look.lastCol && col + span >= width && width > 1
  const rowBand = look.hBand && !firstRow && !lastRow ? ((r - (look.firstRow ? 1 : 0)) % 2 === 0 ? 'band1Horz' : 'band2Horz') : ''
  const colBand = look.vBand && !firstCol && !lastCol ? ((col - (look.firstCol ? 1 : 0)) % 2 === 0 ? 'band1Vert' : 'band2Vert') : ''
  const corner = firstRow ? (firstCol ? 'nwCell' : lastCol ? 'neCell' : '') : lastRow ? (firstCol ? 'swCell' : lastCol ? 'seCell' : '') : ''
  const order = ['wholeTable', colBand, rowBand, firstCol ? 'firstCol' : '', lastCol ? 'lastCol' : '', firstRow ? 'firstRow' : '', lastRow ? 'lastRow' : '', corner]
  const out: TablePart = { look: {} }
  for (const name of order) {
    const p = name ? parts.get(name) : undefined
    if (!p) continue
    Object.assign(out.look, p.look)
    if (p.bg) out.bg = p.bg
  }
  return out
}

/** Text runs of a cell, for telling a header row by its looks. */
const cellRuns = (c: DocCell): DocRun[] =>
  c.blocks.flatMap((b) => (b.t === 'p' ? b.inlines.filter((i): i is DocRun => 'text' in i && !!i.text.trim()) : []))

/** A first row that is all bold, or shaded in one colour, while the rest isn't. */
function looksLikeHeader(rows: DocTable['rows']): boolean {
  const [first, ...rest] = rows
  if (first.cells.length < 2) return false
  const filled = first.cells.filter((c) => cellRuns(c).length)
  if (!filled.length) return false
  const bold = (c: DocCell) => cellRuns(c).every((r) => r.b)
  if (filled.every(bold) && rest.some((r) => r.cells.some((c) => cellRuns(c).length && !bold(c)))) return true
  const bg = first.cells[0].bg
  return !!bg && first.cells.every((c) => c.bg === bg) && rest.every((r) => r.cells.some((c) => c.bg !== bg))
}

function blocks(container: Element, ctx: Ctx): DocBlock[] {
  const out: DocBlock[] = []
  const visit = (el: Element) => {
    for (const c of el.children) {
      switch (c.localName) {
        case 'p':
          paragraph(c, ctx, out)
          break
        case 'tbl':
          out.push(table(c, ctx))
          break
        case 'sdt': {
          const content = kid(c, 'sdtContent')
          if (content) visit(content)
          break
        }
        case 'customXml':
        case 'ins':
        case 'moveTo':
          visit(c)
          break
        case 'AlternateContent': {
          const pick = kid(c, 'Choice') ?? kid(c, 'Fallback')
          if (pick) visit(pick)
          break
        }
        default:
          break
      }
    }
  }
  visit(container)
  return out
}

// ---------- tidying up ----------

const isRun = (i: DocInline): i is RawRun => 'text' in i
const sameLook = (a: RawRun, b: RawRun) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  keys.delete('text')
  for (const k of keys) if (a[k as keyof RawRun] !== b[k as keyof RawRun]) return false
  return true
}

function eachParagraph(list: DocBlock[], fn: (p: DocParagraph) => void) {
  for (const b of list) {
    if (b.t === 'p') fn(b)
    else if (b.t === 'box') eachParagraph(b.blocks, fn)
    else for (const r of b.rows) for (const c of r.cells) eachParagraph(c.blocks, fn)
  }
}

/** Sizes become relative to the body text; big short lines become headings; runs that look the same are joined. */
function tidy(list: DocBlock[]) {
  const top = new Set(list)
  // The body size is the size most of the text has.
  const chars = new Map<number, number>()
  eachParagraph(list, (p) => {
    for (const i of p.inlines) if (isRun(i) && i.sz && i.text.trim()) chars.set(i.sz, (chars.get(i.sz) ?? 0) + i.text.length)
  })
  const body = [...chars.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 22

  eachParagraph(list, (p) => {
    for (const i of p.inlines) {
      if (!isRun(i)) continue
      const rel = i.sz ? i.sz / body : 1
      delete i.sz
      if (Math.abs(rel - 1) >= 0.12 && !p.heading && !p.subtitle) i.size = Math.min(Math.max(Math.round(rel * 20) / 20, 0.7), 2.4)
    }
    const runs = p.inlines.filter(isRun).filter((r) => r.text.trim())
    const text = runs.map((r) => r.text).join('').trim()
    if (top.has(p) && !p.heading && !p.list && runs.length && text.length <= 90 && runs.every((r) => (r.size ?? 1) >= 1.3)) {
      p.heading = runs.every((r) => (r.size ?? 1) >= 1.75) ? 1 : 2
      for (const r of runs) delete r.size
    }
    const merged: DocInline[] = []
    for (const i of p.inlines) {
      const prev = merged[merged.length - 1]
      if (prev && isRun(prev) && isRun(i) && sameLook(prev, i)) prev.text += i.text
      else merged.push(isRun(i) ? { ...i } : i)
    }
    p.inlines = merged
  })
}

/** Several empty paragraphs in a row become one (Word uses them for spacing). */
function dropBlankRuns(list: DocBlock[]): DocBlock[] {
  const out: DocBlock[] = []
  for (const b of list) {
    if (b.t === 'box') b.blocks = dropBlankRuns(b.blocks)
    if (b.t === 'table') for (const r of b.rows) for (const c of r.cells) c.blocks = dropBlankRuns(c.blocks)
    const blank = b.t === 'p' && !b.inlines.some((i) => !isRun(i) || i.text.trim())
    const prev = out[out.length - 1]
    if (blank && (!prev || (prev.t === 'p' && !prev.inlines.some((i) => !isRun(i) || i.text.trim())))) continue
    out.push(b)
  }
  while (out.length) {
    const last = out[out.length - 1]
    if (last.t === 'p' && !last.inlines.some((i) => !isRun(i) || i.text.trim())) out.pop()
    else break
  }
  return out
}

export function paragraphText(p: DocParagraph): string {
  return p.inlines.map((i) => (isRun(i) ? i.text : 'br' in i ? '\n' : '')).join('')
}

function blockText(b: DocBlock): string {
  if (b.t === 'p') return (b.list?.marker ? `${b.list.marker} ` : '') + paragraphText(b)
  if (b.t === 'box') return b.blocks.map(blockText).join('\n')
  return b.rows.map((r) => r.cells.map((c) => c.blocks.map(blockText).join(' ').trim()).join(' | ')).join('\n')
}

// ---------- reading a file ----------

/** Reads a .docx file. Throws DocxError when it isn't one (or is damaged). */
export async function readDocx(buf: ArrayBuffer): Promise<DocxDocument> {
  let parts: Map<string, Uint8Array>
  try {
    parts = await unzipBytes(buf, (n) => /\.(xml|rels)$/i.test(n))
  } catch {
    throw new DocxError()
  }
  const dec = new TextDecoder()
  const xml = (path: string): Document | null => {
    const bytes = parts.get(path)
    if (!bytes) return null
    const doc = new DOMParser().parseFromString(dec.decode(bytes), 'application/xml')
    return doc.getElementsByTagName('parsererror').length ? null : doc
  }
  const root = readRels(xml('_rels/.rels'), '')
  const main = [...root.values()].find((r) => r.type.endsWith('/officeDocument') && !r.external)?.target ?? 'word/document.xml'
  const dir = main.includes('/') ? main.slice(0, main.lastIndexOf('/') + 1) : ''
  const doc = xml(main)
  const body = all(doc, 'body')[0]
  if (!doc || !body) throw new DocxError()
  const rels = readRels(xml(`${dir}_rels/${main.slice(dir.length)}.rels`), dir)
  const part = (type: string, fallback: string) => [...rels.values()].find((r) => r.type.endsWith(type) && !r.external)?.target ?? fallback
  const { styles, tableStyles, defaultPara, baseSz } = readStyles(xml(part('/styles', `${dir}styles.xml`)))
  const ctx: Ctx = {
    rels,
    styles,
    tableStyles,
    defaultPara,
    baseSz: chain(styles, defaultPara).find((s) => s.look.sz)?.look.sz ?? baseSz,
    nums: readNumbering(xml(part('/numbering', `${dir}numbering.xml`))),
    counters: new Map(),
    fields: [],
    media: new Set(),
  }
  const list = blocks(body, ctx)
  tidy(list)
  const tidied = dropBlankRuns(list)

  const images = new Map<string, Blob>()
  if (ctx.media.size) {
    const media = await unzipBytes(buf, (n) => ctx.media.has(n))
    for (const [name, bytes] of media) {
      const type = IMAGE_TYPES[name.split('.').pop()?.toLowerCase() ?? '']
      if (type) images.set(name, new Blob([bytes as BlobPart], { type }))
    }
  }

  const outline: DocxDocument['outline'] = []
  tidied.forEach((b, index) => {
    if (b.t === 'p' && b.heading) {
      const text = paragraphText(b).replace(/\s+/g, ' ').trim()
      if (text) outline.push({ level: b.heading, text, index })
    }
  })
  return { blocks: tidied, images, outline, text: tidied.map(blockText).join('\n').replace(/\n{3,}/g, '\n\n').trim() }
}

/** Bulgarian when most letters are Cyrillic, otherwise Spanish (for the screen reader's voice). */
export function docLang(text: string): 'bg' | 'es' {
  const sample = text.slice(0, 4000)
  const cyr = sample.match(/\p{Script=Cyrillic}/gu)?.length ?? 0
  const lat = sample.match(/\p{Script=Latin}/gu)?.length ?? 0
  return cyr > lat ? 'bg' : 'es'
}
