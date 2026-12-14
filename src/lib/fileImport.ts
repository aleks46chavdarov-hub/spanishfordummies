/**
 * Word lists from files: CSV / TSV (Excel, Numbers, Google Sheets), plain text and Excel .xlsx.
 * No library: .xlsx is a zip of XML files, unzipped with the browser's own DecompressionStream.
 * The rows become "spanish | bulgarian | english" lines for the Paste-a-list check screen.
 */

export type Table = string[][]

/** CSV with quotes; the delimiter (tab, ; or ,) is detected from the first line. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^﻿/, '')
  const firstLine = src.split(/\r?\n/, 1)[0] ?? ''
  const count = (d: string) => firstLine.split(d).length - 1
  const delim = count('\t') ? '\t' : count(';') > count(',') ? ';' : ','
  const rows: Table = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && !cell) quoted = true
    else if (ch === delim) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean))
}

const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8)
const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(data)
      c.close()
    },
  }).pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** The files inside a zip (only the ones asked for), as bytes. Word, Excel and PowerPoint files are zips. */
export async function unzipBytes(buf: ArrayBuffer, wanted: (name: string) => boolean): Promise<Map<string, Uint8Array>> {
  const b = new Uint8Array(buf)
  let eocd = -1
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) {
    if (u32(b, i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Not a zip file')
  const out = new Map<string, Uint8Array>()
  const dec = new TextDecoder()
  let p = u32(b, eocd + 16)
  for (let n = u16(b, eocd + 10); n > 0; n--) {
    if (p + 46 > b.length || u32(b, p) !== 0x02014b50) break
    const method = u16(b, p + 10)
    const size = u32(b, p + 20)
    const nameLen = u16(b, p + 28)
    const local = u32(b, p + 42)
    const name = dec.decode(b.subarray(p + 46, p + 46 + nameLen))
    p += 46 + nameLen + u16(b, p + 30) + u16(b, p + 32)
    if (!wanted(name) || local + 30 > b.length) continue
    const start = local + 30 + u16(b, local + 26) + u16(b, local + 28)
    const raw = b.subarray(start, start + size)
    if (method === 0) out.set(name, raw)
    else if (method === 8) out.set(name, await inflate(raw))
  }
  return out
}

/** The files inside a zip (only the ones asked for), as text. */
export async function unzip(buf: ArrayBuffer, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const dec = new TextDecoder()
  const out = new Map<string, string>()
  for (const [name, bytes] of await unzipBytes(buf, wanted)) out.set(name, dec.decode(bytes))
  return out
}

const byTag = (el: Document | Element, tag: string) => [...el.getElementsByTagNameNS('*', tag)]
const textOf = (el: Element) =>
  byTag(el, 't')
    .filter((t) => !t.closest('rPh')) // skip phonetic hints
    .map((t) => t.textContent ?? '')
    .join('')

function colIndex(ref: string | null, fallback: number): number {
  const letters = ref?.match(/^[A-Z]+/)?.[0]
  if (!letters) return fallback
  return [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
}

/** The first worksheet of an .xlsx file as rows of text. */
export async function readXlsx(buf: ArrayBuffer): Promise<Table> {
  const files = await unzip(buf, (n) => n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/[^/]+\.xml$/.test(n))
  const sheetName = files.has('xl/worksheets/sheet1.xml')
    ? 'xl/worksheets/sheet1.xml'
    : [...files.keys()].filter((n) => n.startsWith('xl/worksheets/')).sort()[0]
  if (!sheetName) throw new Error('No worksheet found')
  const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
  const shared = files.has('xl/sharedStrings.xml') ? byTag(xml(files.get('xl/sharedStrings.xml')!), 'si').map(textOf) : []
  const rows: Table = []
  for (const r of byTag(xml(files.get(sheetName)!), 'row')) {
    const row: string[] = []
    byTag(r, 'c').forEach((c, i) => {
      const type = c.getAttribute('t')
      const v = byTag(c, 'v')[0]?.textContent ?? ''
      const value = type === 's' ? (shared[Number(v)] ?? '') : type === 'inlineStr' ? textOf(c) : type === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : v
      row[colIndex(c.getAttribute('r'), i)] = value.trim()
    })
    const cells = Array.from(row, (x) => x ?? '')
    if (cells.some(Boolean)) rows.push(cells)
  }
  return rows
}

const HEADERS: Record<'spanish' | 'bg' | 'en', RegExp> = {
  spanish: /^(spanish|español|espanol|испански|es|esp|word|palabra|дума)$/i,
  bg: /^(bulgarian|български|bulgaro|búlgaro|bg|бг|превод)$/i,
  en: /^(english|английски|inglés|ingles|en|eng|translation)$/i,
}

/** Rows → "spanish | bg | en" lines. A header row (Spanish / Bulgarian / English…) maps the columns; otherwise the list parser works out the languages. */
export function tableToLines(rows: Table): { text: string; header?: string[] } {
  const head = rows[0]?.map((h) => h.trim()) ?? []
  const col = (k: keyof typeof HEADERS) => head.findIndex((h) => HEADERS[k].test(h))
  const es = col('spanish')
  const bg = col('bg')
  const en = col('en')
  if (es >= 0 && (bg >= 0 || en >= 0)) {
    const text = rows
      .slice(1)
      .map((r) => [r[es], bg >= 0 ? r[bg] : '', en >= 0 ? r[en] : ''].filter((x) => x?.trim()).join(' | '))
      .filter(Boolean)
      .join('\n')
    return { text, header: [head[es], ...(bg >= 0 ? [head[bg]] : []), ...(en >= 0 ? [head[en]] : [])] }
  }
  return {
    text: rows
      .map((r) => r.filter((c) => c.trim()).join(' | '))
      .filter(Boolean)
      .join('\n'),
  }
}

export const WORD_FILE_TYPES = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.csv,.tsv,.txt,.xlsx,text/csv,text/plain,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Reads a CSV, text or Excel file into lines for the Paste-a-list screen, with a short note about what was found. */
/** `all`: every line, when `text` holds only the words marked in red or yellow (Word files). */
export async function readWordFile(file: File): Promise<{ text: string; note: string; all?: string }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.docx')) return readDocxWords(file)
  let rows: Table
  if (name.endsWith('.xlsx')) {
    try {
      rows = await readXlsx(await file.arrayBuffer())
    } catch {
      throw new Error('Couldn’t open this Excel file. In Excel or Numbers, export it as CSV and try again.')
    }
  } else if (name.endsWith('.xls') || name.endsWith('.numbers') || name.endsWith('.ods')) {
    throw new Error('This kind of spreadsheet can’t be opened here. Export it as CSV or .xlsx and try again.')
  } else {
    const raw = await file.text()
    rows = name.endsWith('.txt') && !raw.includes('\t') ? raw.split(/\r?\n/).filter((l) => l.trim()).map((l) => [l.trim()]) : parseCsv(raw)
  }
  const { text, header } = tableToLines(rows)
  const lines = text ? text.split('\n').length : 0
  const note = `Read ${lines} ${lines === 1 ? 'line' : 'lines'} from ${file.name}${header ? ` (columns: ${header.join(', ')})` : ''}.`
  return { text, note }
}

/** A Word file: the words marked in red or yellow, or every line when nothing is marked. */
async function readDocxWords(file: File): Promise<{ text: string; note: string; all?: string }> {
  const [{ readDocx, DocxError }, { markedInDocx }] = await Promise.all([import('./docx'), import('./marked')])
  let doc
  try {
    doc = await readDocx(await file.arrayBuffer())
  } catch (e) {
    throw new Error(e instanceof DocxError ? e.message : 'Couldn’t open this Word file.')
  }
  const marked = markedInDocx(doc)
  const lines = doc.text.split('\n').map((l) => l.trim()).filter((l) => /\p{L}/u.test(l))
  if (marked.length) {
    return {
      all: lines.join('\n'),
      text: marked.join('\n'),
      note: `Found ${marked.length} ${marked.length === 1 ? 'word' : 'words'} marked in red or yellow in “${file.name}”.`,
    }
  }
  return { text: lines.join('\n'), note: `Nothing is marked in red or yellow in “${file.name}”, so here is every line. Tick the words you want.` }
}
