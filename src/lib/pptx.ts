/** PowerPoint (.pptx) slides, read on the phone: each slide's title and text, in the order the slides are shown. */
import { unzip } from './fileImport'

export interface Slide {
  n: number
  title?: string
  lines: { text: string; level: number }[]
}

const all = (el: Document | Element | null | undefined, name: string): Element[] => (el ? [...el.getElementsByTagNameNS('*', name)] : [])
function attr(el: Element | null | undefined, name: string): string | null {
  if (!el) return null
  for (const a of el.attributes) if (a.localName === name) return a.value
  return null
}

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

/** The text of a DrawingML paragraph (a:p): its runs, fields and line breaks. */
function paraText(p: Element): string {
  let out = ''
  const visit = (el: Element) => {
    for (const c of el.children) {
      if (c.localName === 't') out += c.textContent ?? ''
      else if (c.localName === 'br') out += '\n'
      else if (c.localName === 'r' || c.localName === 'fld') visit(c)
    }
  }
  visit(p)
  return out.replace(/[ \t]+/g, ' ').trim()
}

/** Reads the slides of a .pptx file. Throws when it isn't one. */
export async function readPptx(buf: ArrayBuffer): Promise<Slide[]> {
  const files = await unzip(buf, (n) => n === 'ppt/presentation.xml' || n === 'ppt/_rels/presentation.xml.rels' || /^ppt\/slides\/slide\d+\.xml$/.test(n))
  const xml = (s: string | undefined) => (s ? new DOMParser().parseFromString(s, 'application/xml') : null)

  // The order the slides are shown in (file names keep their first number when slides are moved).
  const rels = new Map<string, string>()
  for (const r of all(xml(files.get('ppt/_rels/presentation.xml.rels')), 'Relationship')) {
    const id = attr(r, 'Id')
    const target = attr(r, 'Target')
    if (id && target) rels.set(id, `ppt/${target.replace(/^\.\//, '').replace(/^\/?ppt\//, '')}`)
  }
  const ordered = all(xml(files.get('ppt/presentation.xml')), 'sldId')
    .map((s) => rels.get(rid(s)))
    .filter((p): p is string => !!p && files.has(p))
  const names = ordered.length
    ? ordered
    : [...files.keys()].filter((n) => n.startsWith('ppt/slides/')).sort((a, b) => Number(/(\d+)\.xml$/.exec(a)?.[1]) - Number(/(\d+)\.xml$/.exec(b)?.[1]))
  if (!names.length) throw new Error('No slides found')

  const slides: Slide[] = []
  names.forEach((name) => {
    const doc = xml(files.get(name))
    const sld = doc?.documentElement
    if (!sld || attr(sld, 'show') === '0') return // hidden slide
    const slide: Slide = { n: slides.length + 1, lines: [] }
    for (const shape of all(doc, 'sp')) {
      const type = attr(all(shape, 'ph')[0], 'type')
      const paras = all(shape, 'p')
        .map((p) => ({ text: paraText(p), level: Number(attr(all(p, 'pPr')[0], 'lvl') ?? 0) }))
        .filter((p) => p.text)
      if (!paras.length) continue
      if ((type === 'title' || type === 'ctrTitle') && !slide.title) slide.title = paras.map((p) => p.text).join(' ')
      else slide.lines.push(...paras)
    }
    for (const tbl of all(doc, 'tbl')) {
      for (const tr of all(tbl, 'tr')) {
        const cells = all(tr, 'tc').map((tc) => all(tc, 'p').map(paraText).filter(Boolean).join(' '))
        if (cells.some(Boolean)) slide.lines.push({ text: cells.join(' | '), level: 0 })
      }
    }
    slides.push(slide)
  })
  return slides
}

export function slidesText(slides: Slide[]): string {
  return slides.map((s) => [s.title, ...s.lines.map((l) => l.text)].filter(Boolean).join('\n')).join('\n\n')
}
