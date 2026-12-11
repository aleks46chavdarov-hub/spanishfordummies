import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, ClipboardPaste, Copy, ExternalLink, FileUp, ScanText, Sparkles, X } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { TypeChip } from '../components/WordRow'
import { Button, Card } from '../components/ui'
import type { WordType } from '../lib/db'
import { db } from '../lib/db'
import { addEntries, deleteEntries, spanishWithArticle, typeLabels } from '../lib/entries'
import { createLesson, lessonDateLabel } from '../lib/lessons'
import { CHATGPT_PROMPT, parseList, type ParsedItem } from '../lib/parseList'
import { readWordFile, WORD_FILE_TYPES } from '../lib/fileImport'
import { fold } from '../lib/text'
import { toast } from '../lib/toast'

const EXAMPLE = 'la casa - къща - house\nel médico/la médica - лекар\nvivir - живея - to live'
const NEW_LESSON = '__new'

/** Paste a list (typed notes, iPhone Live Text or a ChatGPT answer), check the words, add them in one go. */
export function AddList() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const fromPhoto = params.has('photo')
  // Settings → Import a file sends CSV / Excel / text files here, already read.
  const handedOver = useLocation().state as { text?: string; note?: string } | null
  const [text, setText] = useState(handedOver?.text ?? '')
  const [fileNote, setFileNote] = useState(handedOver?.note ?? '')
  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<ParsedItem[] | null>(null)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<string | null>(null)
  const [lesson, setLesson] = useState(params.get('lesson') ?? '')
  const [busy, setBusy] = useState(false)

  const existing = useLiveQuery(async () => new Set(await db.entries.orderBy('spanishFolded').uniqueKeys()) as Set<string>, [])
  const lessons = useLiveQuery(() => db.lessons.orderBy('date').reverse().limit(20).toArray(), [])
  const isDup = (i: ParsedItem) => !!existing?.has(fold(i.spanish))

  const read = () => {
    const parsed = parseList(text)
    setItems(parsed)
    // Pre-select words that are new and have a translation.
    setChecked(new Set(parsed.filter((i) => !existing?.has(fold(i.spanish)) && (i.bg || i.en)).map((i) => i.key)))
    setEditing(null)
  }

  const pasteFromClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t) setText((old) => (old ? `${old}\n${t}` : t))
    } catch {
      toast('Tap the box, then Paste from the menu.')
    }
  }

  const openFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const r = await readWordFile(file)
      setText((old) => (old.trim() ? `${old.trimEnd()}\n${r.text}` : r.text))
      setFileNote(r.note)
    } catch (e) {
      toast((e as Error).message)
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CHATGPT_PROMPT)
      toast('Prompt copied. Now open ChatGPT.')
    } catch {
      toast("Couldn't copy. Select the prompt text and copy it.")
    }
  }

  const update = (key: string, patch: Partial<ParsedItem>) =>
    setItems((list) => list?.map((i) => (i.key === key ? { ...i, ...patch } : i)) ?? null)

  const toggle = (key: string) =>
    setChecked((s) => {
      const n = new Set(s)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })

  const chosen = useMemo(() => (items ?? []).filter((i) => checked.has(i.key) && i.spanish.trim()), [items, checked])

  const add = async () => {
    if (!chosen.length) return
    setBusy(true)
    try {
      const lessonId = lesson === NEW_LESSON ? await createLesson() : lesson || undefined
      const ids = await addEntries(
        chosen.map((i) => ({
          spanish: i.spanish,
          bg: i.bg,
          en: i.en,
          type: i.type,
          gender: i.gender,
          article: i.article,
          feminine: i.feminine,
          tags: [],
          lessonId,
        })),
        'paste',
      )
      toast(`¡Listo! Added ${ids.length} ${ids.length === 1 ? 'word' : 'words'}`, { label: 'Undo', run: () => void deleteEntries(ids) }, 8000)
      navigate(lessonId ? `/lessons/${lessonId}` : '/notebook', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="pt-safe mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5">
      <header className="flex min-h-14 items-center gap-2">
        <Link to="/" aria-label="Close" className="-ml-2 grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
          <X className="size-6" />
        </Link>
        <h1 className="flex-1 font-serif text-xl font-semibold">{items ? 'Check the words' : fromPhoto ? 'Words from a photo' : 'Paste a list'}</h1>
        {items && items.length > 0 && (
          <button onClick={() => setItems(null)} className="min-h-11 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-primary-soft">
            Edit text
          </button>
        )}
      </header>

      {!items ? (
        <div className="animate-fade pb-10">
          {fromPhoto && <PhotoHelp onCopyPrompt={copyPrompt} open />}

          <label htmlFor="list" className="label mt-4">
            Your list, one word per line
          </label>
          <textarea
            id="list"
            data-autofocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={EXAMPLE}
            rows={9}
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="input min-h-56 resize-y font-mono text-[15px] leading-relaxed"
          />
          {fileNote && (
            <p role="status" className="mt-2 rounded-xl bg-success-soft px-3 py-2 text-sm font-medium text-success">
              {fileNote}
            </p>
          )}
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Separate the parts with a dash, “|”, “=” or a tab. Spanish, Bulgarian and English can be in any order. A CSV,
            Excel or text file works too.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => void pasteFromClipboard()}>
              <ClipboardPaste className="size-5" aria-hidden="true" /> Paste
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <FileUp className="size-5" aria-hidden="true" /> Open a file
            </Button>
            <Button className="col-span-2" onClick={read} disabled={!text.trim()}>
              Next
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={WORD_FILE_TYPES}
            className="hidden"
            aria-label="Choose a CSV, Excel or text file"
            onChange={(e) => void openFile(e.target.files?.[0])}
          />

          {!fromPhoto && <PhotoHelp onCopyPrompt={copyPrompt} />}
        </div>
      ) : (
        <div className="animate-fade flex flex-1 flex-col pb-4">
          {items.length === 0 ? (
            <Card className="mt-4 text-center">
              <p className="font-semibold">No Spanish words found</p>
              <p className="mt-1 text-[15px] text-ink-soft">Put one word per line, like “la casa - къща”.</p>
              <Button variant="secondary" className="mt-4" onClick={() => setItems(null)}>
                Back to the text
              </Button>
            </Card>
          ) : (
            <>
              <div className="mt-2 flex items-center justify-between px-1 text-sm">
                <span className="font-medium text-ink-soft">
                  {items.length} found · {chosen.length} selected
                </span>
                <button
                  className="min-h-9 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft"
                  onClick={() => setChecked(chosen.length === items.length ? new Set() : new Set(items.map((i) => i.key)))}
                >
                  {chosen.length === items.length ? 'Select none' : 'Select all'}
                </button>
              </div>
              <Card className="mt-2 overflow-hidden p-0">
                <ul className="divide-y divide-line">
                  {items.map((i) => (
                    <ItemRow
                      key={i.key}
                      item={i}
                      checked={checked.has(i.key)}
                      dup={isDup(i)}
                      open={editing === i.key}
                      onToggle={() => toggle(i.key)}
                      onEdit={() => setEditing(editing === i.key ? null : i.key)}
                      onChange={(patch) => update(i.key, patch)}
                    />
                  ))}
                </ul>
              </Card>
            </>
          )}

          {items.length > 0 && (
            <div className="pb-safe sticky bottom-0 -mx-5 mt-auto border-t border-line bg-paper/95 px-5 pb-4 pt-3 backdrop-blur">
              <label htmlFor="lesson" className="label">
                Lesson
              </label>
              <select id="lesson" className="input" value={lesson} onChange={(e) => setLesson(e.target.value)}>
                <option value="">No lesson</option>
                <option value={NEW_LESSON}>New lesson today</option>
                {lessons?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title || lessonDateLabel(l.date)}
                  </option>
                ))}
              </select>
              <Button className="mt-3 w-full" disabled={!chosen.length || busy} onClick={() => void add()}>
                Add {chosen.length} {chosen.length === 1 ? 'word' : 'words'}
              </Button>
            </div>
          )}
        </div>
      )}
    </main>
  )
}

function ItemRow({
  item: i,
  checked,
  dup,
  open,
  onToggle,
  onEdit,
  onChange,
}: {
  item: ParsedItem
  checked: boolean
  dup: boolean
  open: boolean
  onToggle: () => void
  onEdit: () => void
  onChange: (patch: Partial<ParsedItem>) => void
}) {
  const id = `item-${i.key}`
  return (
    <li className={checked ? '' : 'bg-surface-2/50'}>
      <div className="flex items-center gap-1 pr-2">
        <label htmlFor={id} className="grid min-h-15 w-12 shrink-0 cursor-pointer place-items-center">
          <input id={id} type="checkbox" checked={checked} onChange={onToggle} className="size-6 accent-[var(--primary)]" />
          <span className="sr-only">Add {i.spanish}</span>
        </label>
        <button onClick={onEdit} className="flex min-h-15 min-w-0 flex-1 items-center gap-3 py-2 text-left" aria-expanded={open}>
          <TypeChip e={i} />
          <span className="min-w-0 flex-1">
            <span lang="es" className="block truncate font-semibold">
              {spanishWithArticle(i)}
            </span>
            <span className="block truncate text-sm text-ink-soft">
              {[i.bg, i.en].filter(Boolean).join(' · ') || 'No translation yet'}
            </span>
            {(dup || i.fixed) && (
              <span className="mt-1 flex flex-wrap gap-1.5">
                {dup && <Flag>Already in your notebook</Flag>}
                {i.fixed && <Flag>Fixed Cyrillic letters</Flag>}
              </span>
            )}
          </span>
          <ChevronDown className={`size-5 shrink-0 text-ink-soft transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div className="animate-fade grid gap-3 px-4 pb-4 sm:grid-cols-2">
          <Mini label="Spanish" lang="es" value={i.spanish} onChange={(v) => onChange({ spanish: v })} />
          <Mini label="Feminine form" lang="es" value={i.feminine ?? ''} onChange={(v) => onChange({ feminine: v || undefined })} />
          <Mini label="Bulgarian" lang="bg" value={i.bg ?? ''} onChange={(v) => onChange({ bg: v || undefined })} />
          <Mini label="English" lang="en" value={i.en ?? ''} onChange={(v) => onChange({ en: v || undefined })} />
          <div>
            <label className="label" htmlFor={`${id}-type`}>
              Type
            </label>
            <select id={`${id}-type`} className="input" value={i.type} onChange={(e) => onChange({ type: e.target.value as WordType })}>
              {Object.entries(typeLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          {i.type === 'noun' && (
            <div>
              <label className="label" htmlFor={`${id}-gender`}>
                Article
              </label>
              <select
                id={`${id}-gender`}
                className="input"
                value={i.article ?? i.gender ?? ''}
                onChange={(e) => {
                  const v = e.target.value
                  if (v === 'los' || v === 'las') onChange({ article: v, gender: v === 'los' ? 'm' : 'f' })
                  else onChange({ article: undefined, gender: (v || undefined) as ParsedItem['gender'] })
                }}
              >
                <option value="">—</option>
                <option value="m">el</option>
                <option value="f">la</option>
                <option value="mf">el / la</option>
                <option value="los">los (plural only)</option>
                <option value="las">las (plural only)</option>
              </select>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function Flag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-ink">{children}</span>
}

function Mini({ label, lang, value, onChange }: { label: string; lang: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input"
        lang={lang}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    </div>
  )
}

/** How to get words out of a photo for free: iPhone Live Text, or ChatGPT for handwriting. */
function PhotoHelp({ onCopyPrompt, open = false }: { onCopyPrompt: () => void; open?: boolean }) {
  return (
    <details open={open} className="group mt-6 rounded-3xl border border-line bg-surface shadow-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 font-semibold">
        <ScanText className="size-5 text-primary" aria-hidden="true" />
        <span className="flex-1">Words from a photo</span>
        <ChevronDown className="size-5 text-ink-soft transition group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-5 px-5 pb-5 text-[15px] leading-relaxed">
        <div>
          <h2 className="font-semibold">Printed page: iPhone Live Text</h2>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-ink-soft">
            <li>Open the photo (or point the Camera at the page).</li>
            <li>Tap the Live Text button, or press and hold the text.</li>
            <li>Tap “Select All”, then “Copy”.</li>
            <li>Come back here and tap “Paste”.</li>
          </ol>
        </div>
        <div>
          <h2 className="flex items-center gap-1.5 font-semibold">
            <Sparkles className="size-4 text-accent" aria-hidden="true" /> Handwriting: ChatGPT (free)
          </h2>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-ink-soft">
            <li>Copy the prompt below.</li>
            <li>In ChatGPT, paste it and attach the photo.</li>
            <li>Copy ChatGPT's answer and paste it here.</li>
          </ol>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={onCopyPrompt}>
              <Copy className="size-5" aria-hidden="true" /> Copy prompt
            </Button>
            <a
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-5 text-[15px] font-semibold hover:bg-surface-2"
            >
              Open ChatGPT <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>
          <details className="mt-2 text-sm">
            <summary className="min-h-9 cursor-pointer py-2 font-semibold text-primary">Show the prompt</summary>
            <pre className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-3 font-sans text-ink-soft">{CHATGPT_PROMPT}</pre>
          </details>
        </div>
        <p className="text-sm text-ink-soft">On-device scanning (no internet needed) is coming in a later update.</p>
      </div>
    </details>
  )
}
