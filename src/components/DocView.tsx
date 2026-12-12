import { createContext, useContext, useEffect, useRef, type CSSProperties, type ImgHTMLAttributes, type ReactNode } from 'react'
import { dark, readable } from '../lib/contrast'
import { docLang, type DocBlock, type DocInline, type DocParagraph, type DocRun, type DocTable, type DocxDocument } from '../lib/docx'
import type { Slide } from '../lib/pptx'
import { ScrollX } from './ui'

// The page and the grey-beige fill of header cells and text boxes, as they are in dark mode (the darker of the two looks):
// a colour that reads well on these reads well in light mode too.
const PAPER = '#f3ead8'
const FILL = '#e6dcc6'

/** What's behind the text here (the page, a shaded cell, a shaded paragraph), to keep the author's colours readable on it. */
const Behind = createContext(PAPER)

/** The author's colours and highlights, kept readable. */
function runStyle(r: DocRun, around: string): CSSProperties | undefined {
  const s: CSSProperties = {}
  const behind = r.bg ?? around
  if (r.bg) {
    s.backgroundColor = r.bg
    s.WebkitBoxDecorationBreak = 'clone'
    s.boxDecorationBreak = 'clone'
    s.borderRadius = '0.2em'
    s.padding = '0 0.12em'
    if (!r.color && dark(r.bg)) s.color = '#ffffff'
  }
  if (r.color) s.color = readable(r.color, behind)
  if (r.size) s.fontSize = `${r.size}em`
  if (r.smallCaps) s.fontVariant = 'small-caps'
  if (r.caps) s.textTransform = 'uppercase'
  return Object.keys(s).length ? s : undefined
}

function Run({ r }: { r: DocRun }) {
  const cls = [r.b && 'font-bold', r.i && 'italic', r.u && 'underline underline-offset-2', r.strike && 'line-through'].filter(Boolean).join(' ')
  const style = runStyle(r, useContext(Behind))
  let node: ReactNode = cls || style ? (
    <span className={cls || undefined} style={style}>
      {r.text}
    </span>
  ) : (
    r.text
  )
  if (r.sup) node = <sup>{node}</sup>
  else if (r.sub) node = <sub>{node}</sub>
  if (r.href) {
    node = (
      <a href={r.href} target="_blank" rel="noopener noreferrer">
        {node}
      </a>
    )
  }
  return <>{node}</>
}

function Inlines({ items, images }: { items: DocInline[]; images: Map<string, Blob> }) {
  return (
    <>
      {items.map((i, k) => {
        if ('br' in i) return <br key={k} />
        if ('img' in i) {
          const blob = images.get(i.img)
          return blob ? (
            <BlobImg
              key={k}
              blob={blob}
              alt={i.alt}
              style={i.width ? { width: `${i.width}px` } : undefined}
              className="my-1 inline-block h-auto max-w-full rounded-md align-middle"
            />
          ) : null
        }
        return <Run key={k} r={i} />
      })}
    </>
  )
}

const isBlank = (p: DocParagraph) => !p.inlines.some((i) => !('text' in i) || i.text.trim())

function Paragraph({ p, id, images }: { p: DocParagraph; id?: string; images: Map<string, Blob> }) {
  if (isBlank(p)) return <div aria-hidden="true" className="h-2" />
  const content = <Inlines items={p.inlines} images={images} />
  const align = p.align === 'center' ? 'text-center' : p.align === 'right' ? 'text-right' : p.align === 'justify' ? 'text-justify' : ''
  if (p.heading) {
    const cls = `scroll-mt-24 whitespace-pre-wrap font-serif font-semibold leading-snug ${align}`
    if (p.heading === 1) return <h2 id={id} className={`${cls} pt-3 text-[23px]`}>{content}</h2>
    if (p.heading === 2) return <h3 id={id} className={`${cls} pt-2 text-[20px]`}>{content}</h3>
    return <h4 id={id} className={`${cls} pt-1 text-[17px]`}>{content}</h4>
  }
  if (p.subtitle) return <p className={`whitespace-pre-wrap text-lg text-[var(--doc-soft)] ${align}`}>{content}</p>
  if (p.quote) return <blockquote className={`whitespace-pre-wrap border-l-4 border-[var(--doc-line)] pl-4 italic ${align}`}>{content}</blockquote>
  const style: CSSProperties = {}
  if (p.bg) {
    style.backgroundColor = p.bg
    style.padding = '0.3em 0.6em'
    style.borderRadius = '0.5rem'
    if (dark(p.bg)) style.color = '#ffffff'
  }
  if (p.indent) style.paddingLeft = `${p.indent}em`
  return (
    <p className={`whitespace-pre-wrap break-words [tab-size:4] ${align}`} style={style}>
      {p.bg ? <Behind.Provider value={p.bg}>{content}</Behind.Provider> : content}
    </p>
  )
}

function List({ items, images }: { items: DocParagraph[]; images: Map<string, Blob> }) {
  return (
    <ul role="list" className="space-y-1">
      {items.map((p, k) => (
        <li key={k} className="flex gap-2" style={{ paddingLeft: `${p.list!.level * 1.4}em` }}>
          <span className={`shrink-0 tabular-nums ${p.list!.ordered ? 'min-w-[1.4em] font-semibold' : 'w-[1em] text-center'}`}>{p.list!.marker}</span>
          <span className="min-w-0 flex-1 whitespace-pre-wrap break-words [tab-size:4]">
            <Inlines items={p.inlines} images={images} />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Table({ t, images }: { t: DocTable; images: Map<string, Blob> }) {
  const around = useContext(Behind)
  const head = t.rows.findIndex((r) => !r.header)
  const headRows = head === -1 ? t.rows : t.rows.slice(0, head)
  const bodyRows = head === -1 ? [] : t.rows.slice(head)
  const row = (r: DocTable['rows'][number], i: number, header: boolean) => (
    <tr key={i}>
      {r.cells.map((c, k) => {
        const style = c.bg ? { backgroundColor: c.bg, color: dark(c.bg) ? '#ffffff' : undefined } : undefined
        const cls = 'border border-[var(--doc-line)] px-2.5 py-1.5 text-left align-top font-normal'
        const inner = (
          <Behind.Provider value={c.bg ?? (header ? FILL : around)}>
            <Blocks blocks={c.blocks} images={images} tight />
          </Behind.Provider>
        )
        return header ? (
          <th key={k} scope="col" colSpan={c.colSpan} rowSpan={c.rowSpan} className={`${cls} bg-[var(--doc-fill)]`} style={style}>
            {inner}
          </th>
        ) : (
          <td key={k} colSpan={c.colSpan} rowSpan={c.rowSpan} className={cls} style={style}>
            {inner}
          </td>
        )
      })}
    </tr>
  )
  return (
    <ScrollX label="Table" className="-mx-1 px-1">
      <table className="min-w-full border-collapse text-[15px] leading-snug">
        {headRows.length > 0 && <thead>{headRows.map((r, i) => row(r, i, true))}</thead>}
        {bodyRows.length > 0 && <tbody>{bodyRows.map((r, i) => row(r, i, false))}</tbody>}
      </table>
    </ScrollX>
  )
}

function Blocks({ blocks, images, tight, ids }: { blocks: DocBlock[]; images: Map<string, Blob>; tight?: boolean; ids?: boolean }) {
  const out: ReactNode[] = []
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (b.t === 'p' && b.list) {
      const start = i
      const items: DocParagraph[] = []
      while (i < blocks.length && blocks[i].t === 'p' && (blocks[i] as DocParagraph).list) items.push(blocks[i++] as DocParagraph)
      i--
      out.push(<List key={start} items={items} images={images} />)
    } else if (b.t === 'p') out.push(<Paragraph key={i} p={b} id={ids && b.heading ? `doc-h-${i}` : undefined} images={images} />)
    else if (b.t === 'table') out.push(<Table key={i} t={b} images={images} />)
    else {
      out.push(
        <aside key={i} className="rounded-xl border-2 border-[var(--doc-line)] bg-[var(--doc-fill)] px-4 py-3">
          <Behind.Provider value={FILL}>
            <Blocks blocks={b.blocks} images={images} tight />
          </Behind.Provider>
        </aside>,
      )
    }
  }
  return <div className={tight ? 'space-y-1' : 'space-y-3'}>{out}</div>
}

/** A picture from a file: its address is made when shown and let go when it goes away. */
function BlobImg({ blob, ...props }: { blob: Blob } & ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return <img ref={ref} alt="" {...props} />
}

/** A Word document, drawn as a page: headings, colours, lists, tables, pictures, text boxes. */
export function DocxView({ doc }: { doc: DocxDocument }) {
  const images = doc.images
  return (
    <div className="paper overflow-hidden rounded-3xl border border-line px-5 py-6 text-[16px] leading-relaxed shadow-card sm:px-8 sm:py-8" lang={docLang(doc.text)}>
      {doc.blocks.length ? <Blocks blocks={doc.blocks} images={images} ids /> : <p className="text-[var(--doc-soft)]">This document is empty.</p>}
    </div>
  )
}

/** The document's headings, to jump to a part. */
export function DocOutline({ outline }: { outline: DocxDocument['outline'] }) {
  if (outline.length < 3) return null
  const jump = (index: number) => document.getElementById(`doc-h-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <details className="group rounded-2xl border border-line bg-surface shadow-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
        <span>Contents · {outline.length} parts</span>
        <span aria-hidden="true" className="text-ink-soft transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <nav aria-label="Contents" className="border-t border-line px-2 py-2">
        <ul>
          {outline.map((h) => (
            <li key={h.index}>
              <button
                onClick={() => jump(h.index)}
                className="flex min-h-11 w-full items-center rounded-xl px-2 text-left text-[15px] hover:bg-surface-2"
                style={{ paddingLeft: `${0.5 + (h.level - 1) * 1}rem` }}
              >
                <span className={h.level === 1 ? 'font-semibold' : 'text-ink-soft'}>{h.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  )
}

/** PowerPoint slides as a column of cards. */
export function SlidesView({ slides }: { slides: Slide[] }) {
  return (
    <ol className="space-y-3" lang={docLang(slides.map((x) => `${x.title ?? ''} ${x.lines.map((l) => l.text).join(' ')}`).join(' '))}>
      {slides.map((s) => (
        <li key={s.n} className="paper rounded-3xl border border-line px-5 py-5 shadow-card">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--doc-soft)]">Slide {s.n}</div>
          {s.title && <h2 className="mt-1 font-serif text-xl font-semibold leading-snug">{s.title}</h2>}
          {s.lines.length > 0 && (
            <ul role="list" className="mt-2 space-y-1">
              {s.lines.map((l, i) => (
                <li key={i} className="flex gap-2" style={{ paddingLeft: `${l.level * 1.25}em` }}>
                  <span aria-hidden="true">•</span>
                  <span className="min-w-0 whitespace-pre-wrap break-words">{l.text}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

/** A spreadsheet's first sheet. */
export function SheetView({ rows }: { rows: string[][] }) {
  const shown = rows.slice(0, 400)
  const width = Math.max(...shown.map((r) => r.length), 1)
  return (
    <div className="paper overflow-hidden rounded-3xl border border-line shadow-card" lang={docLang(shown.flat().join(' '))}>
      <ScrollX label="Spreadsheet" className="p-3">
        <table className="min-w-full border-collapse text-[15px] leading-snug">
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className={i === 0 ? 'bg-[var(--doc-fill)] font-semibold' : undefined}>
                {Array.from({ length: width }, (_, k) => (
                  <td key={k} className="border border-[var(--doc-line)] px-2.5 py-1.5 align-top">
                    {r[k] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollX>
      {rows.length > shown.length && <p className="px-4 pb-3 text-sm text-[var(--doc-soft)]">Showing the first {shown.length} of {rows.length} rows.</p>}
    </div>
  )
}

export function TextView({ text }: { text: string }) {
  return (
    <div className="paper whitespace-pre-wrap break-words rounded-3xl border border-line px-5 py-6 text-[16px] leading-relaxed shadow-card [tab-size:4] sm:px-8" lang={docLang(text)}>
      {text}
    </div>
  )
}
