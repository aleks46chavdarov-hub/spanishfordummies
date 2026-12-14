import { ChevronRight, FileUp } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { LessonFile } from '../lib/db'
import { kindLabels } from '../lib/files'
import { Art } from './Art'
import { FileRow } from './LessonFiles'
import { Card, SectionTitle } from './ui'
import { useAddFiles } from './useAddFiles'

/** The grammar sheets from the starter pack plus the learner's own files (Word, PDF, slides…). */
export function GrammarLibrary({ sheets, files, lessonTitles }: { sheets: { id: string; title: string; subtitle?: string }[]; files: LessonFile[]; lessonTitles: Map<string, string> }) {
  const navigate = useNavigate()
  const [allSheets, setAllSheets] = useState(false)
  const [allFiles, setAllFiles] = useState(false)
  const { pick, input, busy } = useAddFiles(undefined, (r) => {
    if (r.files.length === 1) navigate(`/files/${r.files[0].id}`, { state: { from: '/grammar' } })
  })
  const shownSheets = allSheets ? sheets : sheets.slice(0, 6)
  const shownFiles = allFiles ? files : files.slice(0, 5)

  return (
    <section id="grammar" className="scroll-mt-4" aria-labelledby="grammar-title">
      <SectionTitle
        action={
          <button onClick={pick} disabled={busy} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary">
            <FileUp className="size-4" aria-hidden="true" /> {busy ? 'Saving…' : 'Add a file'}
          </button>
        }
      >
        <span id="grammar-title">Sheets and files</span>
      </SectionTitle>

      {sheets.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-line py-3 pl-5 pr-3">
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-lg font-semibold leading-snug">Your grammar sheets</span>
              <span className="mt-0.5 block text-sm leading-snug text-ink-soft">Rules, tables and traps from your notes, each with practice.</span>
            </span>
            <Art name="grammar" className="w-28 shrink-0 sm:w-36" />
          </div>
          <ul className="divide-y divide-line">
            {shownSheets.map((s, i) => (
              <li key={s.id}>
                <Link to={`/grammar/${s.id}`} className="flex min-h-16 items-center gap-3 px-5 py-3 transition hover:bg-surface-2">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft font-serif text-lg font-semibold">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">{s.title}</span>
                    {s.subtitle && <span className="block truncate text-sm text-ink-soft">{s.subtitle}</span>}
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {sheets.length > 6 && (
            <button onClick={() => setAllSheets(!allSheets)} className="flex min-h-12 w-full items-center justify-center border-t border-line text-sm font-semibold text-primary hover:bg-surface-2">
              {allSheets ? 'Show fewer' : `Show all ${sheets.length} sheets`}
            </button>
          )}
        </Card>
      )}

      {files.length > 0 && (
        <Card className={`overflow-hidden p-0 ${sheets.length ? 'mt-3' : ''}`}>
          <h3 className="px-5 pt-4 text-xs font-semibold uppercase tracking-wider text-ink-soft">Your files</h3>
          <ul className="divide-y divide-line">
            {shownFiles.map((f) => (
              <li key={f.id}>
                <FileRow f={f} from="/grammar" sub={`${kindLabels[f.kind]} · ${(f.lessonId && lessonTitles.get(f.lessonId)) || 'Library'}`} />
              </li>
            ))}
          </ul>
          {files.length > 5 && (
            <button onClick={() => setAllFiles(!allFiles)} className="flex min-h-12 w-full items-center justify-center border-t border-line text-sm font-semibold text-primary hover:bg-surface-2">
              {allFiles ? 'Show fewer' : `Show all ${files.length} files`}
            </button>
          )}
        </Card>
      )}

      {!files.length && (
        <button
          onClick={pick}
          disabled={busy}
          className={`flex min-h-20 w-full items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-4 text-left hover:bg-surface ${sheets.length ? 'mt-3' : ''}`}
        >
          {sheets.length ? (
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-masc-soft text-masc">
              <FileUp className="size-6" aria-hidden="true" />
            </span>
          ) : (
            <Art name="grammar" className="w-24 shrink-0" />
          )}
          <span>
            <span className="block font-semibold">Add your grammar files</span>
            <span className="block text-sm text-ink-soft">Word documents, PDFs or slides. Word files open right here, with their tables and colours.</span>
          </span>
        </button>
      )}
      {!sheets.length && (
        <p className="mt-3 px-1 text-sm text-ink-soft">
          Your grammar sheets (rules, tables, traps) come with the starter pack.{' '}
          <Link to="/settings#data" className="font-semibold text-primary">
            Import it
          </Link>
        </p>
      )}
      {input}
    </section>
  )
}
