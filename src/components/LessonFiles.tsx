import { useLiveQuery } from 'dexie-react-hooks'
import { AudioLines, ChevronRight, File, FileSpreadsheet, FileText, FileUp, Image, Loader2, NotebookText, Plus, Presentation, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import type { FileKind, LessonFile } from '../lib/db'
import { fileTitle, formatSize, kindLabels, lessonFiles } from '../lib/files'
import { useAddFiles } from './useAddFiles'
import { Card, SectionTitle } from './ui'

const KIND_ICON: Record<FileKind, { icon: LucideIcon; cls: string }> = {
  word: { icon: FileText, cls: 'bg-masc-soft text-masc' },
  pdf: { icon: FileText, cls: 'bg-primary-soft text-primary' },
  slides: { icon: Presentation, cls: 'bg-accent-soft text-ink' },
  sheet: { icon: FileSpreadsheet, cls: 'bg-success-soft text-success' },
  text: { icon: NotebookText, cls: 'bg-surface-2 text-ink-soft' },
  image: { icon: Image, cls: 'bg-primary-soft text-primary' },
  audio: { icon: AudioLines, cls: 'bg-accent-soft text-ink' },
  other: { icon: File, cls: 'bg-surface-2 text-ink-soft' },
}

export function FileIcon({ kind, className = 'size-11' }: { kind: FileKind; className?: string }) {
  const { icon: Icon, cls } = KIND_ICON[kind]
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${cls} ${className}`}>
      <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}

/** One file in a list: icon, name, what it is. Opens the file page. */
export function FileRow({ f, from, sub }: { f: LessonFile; from: string; sub?: string }) {
  return (
    <Link to={`/files/${f.id}`} state={{ from }} className="flex min-h-16 items-center gap-3 px-5 py-3 transition hover:bg-surface-2">
      <FileIcon kind={f.kind} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{fileTitle(f)}</span>
        <span className="block truncate text-sm text-ink-soft">{sub ?? `${kindLabels[f.kind]} · ${formatSize(f.size)}`}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
    </Link>
  )
}

/** A lesson's files (Word, PDF, slides…): a list, add more, tap to read. */
export function LessonFiles({ lessonId }: { lessonId: string }) {
  const files = useLiveQuery(() => lessonFiles(lessonId), [lessonId])
  const { pick, input, busy } = useAddFiles(lessonId)
  const count = files?.length ?? 0

  return (
    <section aria-labelledby="files-title">
      <SectionTitle action={count > 0 && <span className="text-sm text-ink-soft">{count}</span>}>
        <span id="files-title">Files</span>
      </SectionTitle>
      {files === undefined ? (
        <div className="h-16" />
      ) : count === 0 ? (
        <button
          onClick={pick}
          disabled={busy}
          className="flex min-h-24 w-full items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-4 text-left hover:bg-surface"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-masc-soft text-masc">
            {busy ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <FileUp className="size-6" aria-hidden="true" />}
          </span>
          <span>
            <span className="block font-semibold">{busy ? 'Saving…' : 'Add files'}</span>
            <span className="block text-sm text-ink-soft">Word, PDF, PowerPoint, a recording… They stay with this lesson.</span>
          </span>
        </button>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-line">
            {files.map((f) => (
              <li key={f.id}>
                <FileRow f={f} from={`/lessons/${lessonId}`} />
              </li>
            ))}
          </ul>
          <button
            onClick={pick}
            disabled={busy}
            className="flex min-h-12 w-full items-center gap-2 border-t border-line px-5 text-[15px] font-semibold text-primary hover:bg-surface-2"
          >
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
            {busy ? 'Saving…' : 'Add files'}
          </button>
        </Card>
      )}
      {input}
    </section>
  )
}
