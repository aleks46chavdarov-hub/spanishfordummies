import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, ChevronLeft, Lightbulb, Trash2, Volume2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { Art } from '../components/Art'
import { Card, ScrollX } from '../components/ui'
import { db, type GrammarBlock } from '../lib/db'
import { canSpeak, speak } from '../lib/speech'
import { practiceFor } from '../lib/sheetPractice'
import { buttonClass } from '../components/button-class'
import { ListSkeleton } from './Notebook'
import { deleteSheet, MINE, restoreSheet } from '../lib/grammarCapture'
import { toast } from '../lib/toast'

export function GrammarPage() {
  const { id = '' } = useParams()
  const sheet = useLiveQuery(() => db.grammarSheets.get(id).then((s) => s ?? null), [id])
  const navigate = useNavigate()
  const remove = async () => {
    const gone = await deleteSheet(id)
    navigate('/grammar')
    if (gone) toast(`“${gone.title}” deleted`, { label: 'Undo', run: () => void restoreSheet(gone) })
  }
  if (sheet === undefined) return <ListSkeleton />
  if (sheet === null) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-xl font-semibold">Sheet not found.</p>
        <Link to="/grammar" className="mt-4 inline-block font-semibold text-primary">
          Back to grammar
        </Link>
      </div>
    )
  }
  return (
    <article className="pb-6">
      <Link to="/grammar" className="-ml-2 mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 font-semibold text-primary md:mt-8">
        <ChevronLeft className="size-5" aria-hidden="true" /> Grammar
      </Link>
      <div className="mt-1 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-[28px] font-semibold leading-tight">{sheet.title}</h1>
          {sheet.subtitle && <p className="mt-1 text-ink-soft">{sheet.subtitle}</p>}
        </div>
        <Art name="grammar" className="-mt-1 w-24 shrink-0 md:w-32" />
      </div>
      <div className="mt-5 space-y-4" lang="bg">
        {sheet.blocks.map((b, i) => (
          <Block key={i} b={b} />
        ))}
      </div>
      <Practice links={practiceFor(sheet)} />
      {sheet.tags.includes(MINE) && (
        <button onClick={() => void remove()} className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-danger hover:bg-danger-soft">
          <Trash2 className="size-5" aria-hidden="true" /> Delete this sheet
        </button>
      )}
    </article>
  )
}

/** "Hablo inglés. – Говоря английски." → Spanish part + translation. */
function splitExample(s: string): [string, string | undefined] {
  const i = s.indexOf(' – ')
  return i === -1 ? [s, undefined] : [s.slice(0, i), s.slice(i + 3)]
}

function Block({ b }: { b: GrammarBlock }) {
  switch (b.t) {
    case 'h':
      return <h2 className="pt-3 font-serif text-xl font-semibold">{b.text}</h2>
    case 'p':
      return <p className="leading-relaxed">{b.text}</p>
    case 'tip':
      return (
        <p className="flex gap-3 rounded-2xl bg-success-soft p-4 leading-relaxed">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
          <span>{b.text}</span>
        </p>
      )
    case 'table':
      return (
        <Card className="overflow-hidden p-0">
          <ScrollX label="Table">
            <table className="w-full border-collapse text-left text-[15px]">
              <thead>
                <tr className="bg-surface-2">
                  {b.head.map((h, i) => (
                    <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 text-[13px] font-semibold text-ink-soft">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {b.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className={`px-4 py-2.5 align-top ${j === 0 ? 'font-semibold' : ''}`} lang={j === 0 ? undefined : 'es'}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollX>
        </Card>
      )
    case 'ex':
      return (
        <ul className="space-y-1">
          {b.items.map((s, i) => {
            const [es, bg] = splitExample(s)
            return (
              <li key={i} className="flex items-start gap-1 rounded-xl py-1">
                {canSpeak && (
                  <button
                    onClick={() => speak(es)}
                    aria-label={`Pronounce: ${es}`}
                    className="-ml-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-surface-2 active:text-primary"
                  >
                    <Volume2 className="size-4" />
                  </button>
                )}
                <span className="pt-1.5 leading-snug">
                  <span lang="es" className="font-semibold">
                    {es}
                  </span>
                  {bg && <span className="text-ink-soft"> — {bg}</span>}
                </span>
              </li>
            )
          })}
        </ul>
      )
    case 'trap':
      return (
        <div className="rounded-2xl border border-accent/40 bg-accent-soft p-4">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-5 text-ink" aria-hidden="true" /> Капани (traps)
          </div>
          <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
            {b.items.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )
  }
}

function Practice({ links }: { links: ReturnType<typeof practiceFor> }) {
  if (!links.length) return null
  return (
    <Card className="mt-6">
      <h2 className="font-serif text-lg font-semibold">Practise this</h2>
      <div className="mt-3 grid gap-2">
        {links.map((l, i) => (
          <Link key={l.to} to={l.to} className={buttonClass(i === 0 ? 'primary' : 'secondary')}>
            {l.label}
          </Link>
        ))}
      </div>
    </Card>
  )
}
