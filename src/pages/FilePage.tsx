import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ExternalLink, ListChecks, Share, Target, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { buttonClass } from '../components/button-class'
import { DocOutline, DocxView, SheetView, SlidesView, TextView } from '../components/DocView'
import { FileIcon } from '../components/LessonFiles'
import { Button, Card } from '../components/ui'
import { db, type LessonFile } from '../lib/db'
import { readDocx, type DocxDocument } from '../lib/docx'
import { readXlsx } from '../lib/fileImport'
import { deleteFile, fileTitle, formatSize, kindLabels, moveFile, renameFile, restoreFile, shareFile } from '../lib/files'
import { lessonDateLabel, todayIso } from '../lib/lessons'
import { readPptx, type Slide } from '../lib/pptx'
import { practiceForText } from '../lib/sheetPractice'
import { toast } from '../lib/toast'
import { ListSkeleton } from './Notebook'

type Content =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'word'; doc: DocxDocument }
  | { state: 'slides'; slides: Slide[] }
  | { state: 'sheet'; rows: string[][] }
  | { state: 'text'; text: string }
  | { state: 'url'; url: string }
  | { state: 'none' }

/** Reads a file for showing: Word, slides, sheets and text are read here; pictures, recordings and PDFs get an address. */
function useContent(f: LessonFile): Content {
  const [content, setContent] = useState<Content>({ state: 'loading' })
  useEffect(() => {
    let live = true
    let url: string | undefined
    const show = (c: Content) => live && setContent(c)
    void (async () => {
      try {
        if (f.kind === 'word') show({ state: 'word', doc: await readDocx(await f.blob.arrayBuffer()) })
        else if (f.kind === 'slides') show({ state: 'slides', slides: await readPptx(await f.blob.arrayBuffer()) })
        else if (f.kind === 'sheet') show({ state: 'sheet', rows: await readXlsx(await f.blob.arrayBuffer()) })
        else if (f.kind === 'text') show({ state: 'text', text: await f.blob.text() })
        else if (f.kind === 'image' || f.kind === 'audio' || f.kind === 'pdf') {
          if (!live) return
          url = URL.createObjectURL(f.blob)
          show({ state: 'url', url })
        } else show({ state: 'none' })
      } catch {
        show({ state: 'error' })
      }
    })()
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
    // The file's content never changes (a rename keeps the same file).
  }, [f.id, f.kind, f.blob])
  return content
}

export function FilePage() {
  const { id = '' } = useParams()
  const file = useLiveQuery(() => db.files.get(id).then((f) => f ?? null), [id])
  if (file === undefined) return <ListSkeleton />
  if (file === null) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-xl font-semibold">This file isn't here anymore.</p>
        <Link to="/lessons" className="mt-4 inline-block font-semibold text-primary">
          Back to lessons
        </Link>
      </div>
    )
  }
  return <FileView key={file.id} file={file} />
}

const OLD_FORMATS = /\.(doc|pages|odt|rtf|ppt|key|odp|xls|numbers|ods)$/i

function FileView({ file }: { file: LessonFile }) {
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const lessons = useLiveQuery(() => db.lessons.toArray().then((l) => l.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)), [])
  const content = useContent(file)
  const [title, setTitle] = useState(fileTitle(file))
  const titleRef = useRef<HTMLTextAreaElement>(null)

  const lesson = lessons?.find((l) => l.id === file.lessonId)
  const back = from ?? (lesson ? `/lessons/${lesson.id}` : '/lessons#grammar')
  const backLabel = back.startsWith('/lessons/') ? 'Lesson' : 'Lessons'
  const added = new Date(file.createdAt)

  // A long name wraps instead of being cut off.
  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [title])

  const practice = useMemo(() => {
    const headings = content.state === 'word' ? content.doc.outline.map((h) => h.text).join('\n') : (file.text ?? '').slice(0, 1500)
    return practiceForText(`${file.name}\n${headings}`, 4)
  }, [content, file.name, file.text])

  function saveTitle() {
    const t = title.trim()
    if (!t) setTitle(fileTitle(file))
    else if (t !== fileTitle(file)) void renameFile(file.id, t)
  }

  async function remove() {
    const undo = await deleteFile(file.id)
    navigate(back, { replace: true })
    if (undo) toast(`“${fileTitle(undo)}” deleted`, { label: 'Undo', run: () => void restoreFile(undo) })
  }

  async function open() {
    const how = await shareFile(file)
    if (how === 'downloaded') toast('Downloaded')
  }

  function findWords() {
    navigate(`/add/list${file.lessonId ? `?lesson=${file.lessonId}` : ''}`, {
      state: { text: file.text, note: `Lines from “${fileTitle(file)}”. Untick anything that isn't a word you want to keep.` },
    })
  }

  return (
    <article className="pb-6">
      <Link to={back} className="-ml-2 mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 font-semibold text-primary md:mt-8">
        <ChevronLeft className="size-5" aria-hidden="true" /> {backLabel}
      </Link>

      <div className="mt-1 flex items-start gap-3">
        <FileIcon kind={file.kind} className="mt-1 size-12" />
        <div className="min-w-0 flex-1">
          <label htmlFor="file-title" className="sr-only">
            File name
          </label>
          <textarea
            id="file-title"
            ref={titleRef}
            rows={1}
            value={title}
            enterKeyHint="done"
            onChange={(e) => setTitle(e.target.value.replace(/\s*\n\s*/g, ' '))}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
            className="block w-full resize-none overflow-hidden rounded-xl bg-transparent px-1 py-0.5 font-serif text-[26px] font-semibold leading-tight focus:bg-surface focus:outline-none"
          />
          <p className="px-1 text-sm text-ink-soft">
            {kindLabels[file.kind]} · {formatSize(file.size)} · added {todayIso(added) === todayIso() ? 'today' : lessonDateLabel(todayIso(added))}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
        <label htmlFor="file-lesson" className="text-sm font-medium text-ink-soft">
          Kept in
        </label>
        <select
          id="file-lesson"
          value={lesson ? lesson.id : ''}
          onChange={(e) => {
            const to = e.target.value || undefined
            void moveFile(file.id, to).then(() => toast(to ? 'Moved to the lesson' : 'Moved to the grammar library'))
          }}
          className="min-h-10 max-w-full rounded-lg bg-surface-2 px-2 text-[16px] text-ink"
        >
          <option value="">Grammar library</option>
          {lessons?.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </div>

      <div className={`mt-4 grid gap-2 ${file.text ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {file.text && (
          <Button onClick={findWords}>
            <ListChecks className="size-5" aria-hidden="true" /> Find words
          </Button>
        )}
        <Button variant={file.text ? 'secondary' : 'primary'} onClick={() => void open()}>
          {file.text ? <Share className="size-5" aria-hidden="true" /> : <ExternalLink className="size-5" aria-hidden="true" />}
          {/* Two buttons share the row: a short word keeps both on one line. The share sheet also opens it in Word, Files… */}
          {file.text ? 'Share' : 'Open or share'}
        </Button>
      </div>

      {practice.length > 0 && (
        <Card className="mt-4 py-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Practise this</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {practice.map((p) => (
              <li key={p.to}>
                <Link to={p.to} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
                  <Target className="size-4 text-primary" aria-hidden="true" />
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-4 space-y-3">
        <Body file={file} content={content} onOpen={() => void open()} />
      </div>

      <button
        onClick={() => void remove()}
        className="mx-auto mt-10 flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-danger hover:bg-surface-2"
      >
        <Trash2 className="size-4" aria-hidden="true" /> Delete file
      </button>
    </article>
  )
}

function Body({ file, content, onOpen }: { file: LessonFile; content: Content; onOpen: () => void }) {
  switch (content.state) {
    case 'loading':
      return (
        <div className="paper space-y-3 rounded-3xl border border-line px-5 py-6 shadow-card" aria-label="Opening the file…" role="status">
          {[90, 70, 85, 60, 75].map((w, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-[var(--doc-fill)]" style={{ width: `${w}%` }} />
          ))}
        </div>
      )
    case 'word':
      return (
        <>
          <DocOutline outline={content.doc.outline} />
          <DocxView doc={content.doc} />
        </>
      )
    case 'slides':
      return content.slides.length ? <SlidesView slides={content.slides} /> : <Note text="These slides have no text to show." onOpen={onOpen} />
    case 'sheet':
      return content.rows.length ? <SheetView rows={content.rows} /> : <Note text="This sheet is empty." onOpen={onOpen} />
    case 'text':
      return <TextView text={content.text} />
    case 'url':
      if (file.kind === 'image') return <img src={content.url} alt={fileTitle(file)} className="w-full rounded-3xl border border-line bg-surface-2 shadow-card" />
      if (file.kind === 'audio') {
        return (
          <Card>
            <audio controls src={content.url} className="w-full" preload="metadata">
              <track kind="captions" />
            </audio>
          </Card>
        )
      }
      return (
        <>
          <iframe title={`Preview of ${fileTitle(file)}`} src={content.url} className="h-[70dvh] w-full rounded-3xl border border-line bg-white shadow-card" />
          <p className="px-1 text-sm text-ink-soft">
            For the whole PDF with zoom, tap{' '}
            <button onClick={onOpen} className="font-semibold text-primary underline-offset-2 hover:underline">
              Open
            </button>
            .
          </p>
        </>
      )
    case 'error':
      return (
        <Note
          text="This file couldn’t be opened here. It may be damaged, or saved in a newer format. You can still open it in another app."
          onOpen={onOpen}
        />
      )
    default:
      return (
        <Note
          text={
            OLD_FORMATS.test(file.name)
              ? 'This kind of file opens in another app. Tip: save it as Word (.docx) or PDF, and it opens right here, with search inside.'
              : 'This kind of file opens in another app.'
          }
          onOpen={onOpen}
        />
      )
  }
}

function Note({ text, onOpen }: { text: string; onOpen: () => void }) {
  return (
    <Card className="flex flex-col items-start gap-4">
      <p className="text-[15px] leading-relaxed text-ink-soft">{text}</p>
      <button onClick={onOpen} className={buttonClass('secondary')}>
        <ExternalLink className="size-5" aria-hidden="true" /> Open in another app
      </button>
    </Card>
  )
}
