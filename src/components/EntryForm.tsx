import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Check, ChevronDown, Loader2, Sparkles, Trash2, Volume2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { db, type Entry, type WordType } from '../lib/db'
import {
  addEntry,
  deleteEntry,
  emptyDraft,
  findDuplicates,
  headword,
  restoreEntry,
  spokenForm,
  typeLabels,
  updateEntry,
  type EntryDraft,
} from '../lib/entries'
import { canSpeak, speak } from '../lib/speech'
import { fixLookalikes, hasCyrillic } from '../lib/text'
import { toast } from '../lib/toast'
import { suggestTranslation, type TLang } from '../lib/translate'
import { AccentBar } from './AccentBar'

const types: WordType[] = ['noun', 'verb', 'adjective', 'phrase', 'expression', 'adverb', 'other']

const genders: { label: string; gender: Entry['gender']; article?: Entry['article'] }[] = [
  { label: 'el', gender: 'm' },
  { label: 'la', gender: 'f' },
  { label: 'el / la', gender: 'mf' },
  { label: 'los', gender: 'm', article: 'los' },
  { label: 'las', gender: 'f', article: 'las' },
]

function toDraft(e: Entry): EntryDraft {
  const { spanish, en, bg, type, gender, article, feminine, plural, exampleEs, exampleEn, exampleBg, notes, tags, lessonId } = e
  return { spanish, en, bg, type, gender, article, feminine, plural, exampleEs, exampleEn, exampleBg, notes, tags, lessonId }
}

export function EntryForm({
  initial,
  lessonId,
  onClose,
  onOpenEntry,
}: {
  initial?: Entry
  lessonId?: string
  onClose: () => void
  onOpenEntry: (id: string) => void
}) {
  const [draft, setDraft] = useState<EntryDraft>(() => (initial ? toDraft(initial) : emptyDraft(lessonId)))
  const [tagsText, setTagsText] = useState(() => (initial?.tags ?? []).join(', '))
  const [more, setMore] = useState(
    () => !!initial && !!(initial.plural || initial.exampleEs || initial.notes || initial.tags.length || initial.exampleBg),
  )
  const [error, setError] = useState('')
  const [added, setAdded] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const spanishRef = useRef<HTMLInputElement>(null)
  const exampleRef = useRef<HTMLTextAreaElement>(null)

  const set = (patch: Partial<EntryDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const duplicates = useLiveQuery(() => findDuplicates(draft.spanish, initial?.id), [draft.spanish, initial?.id]) ?? []
  const lessons = useLiveQuery(() => db.lessons.orderBy('date').reverse().toArray(), []) ?? []

  const showFeminine = draft.type === 'adjective' || (draft.type === 'noun' && draft.gender === 'm' && !draft.article)

  async function save(another: boolean) {
    if (!draft.spanish.trim()) {
      setError('Write the Spanish word first.')
      spanishRef.current?.focus()
      return
    }
    setSaving(true)
    const d: EntryDraft = { ...draft, tags: tagsText.split(',') }
    try {
      if (initial) {
        await updateEntry(initial.id, d)
        toast('Changes saved')
        onClose()
      } else {
        await addEntry(d)
        if (another) {
          setAdded((a) => [headword({ spanish: d.spanish.trim(), feminine: d.feminine?.trim() }), ...a])
          setDraft({ ...emptyDraft(d.lessonId), type: d.type })
          setError('')
          spanishRef.current?.focus()
        } else {
          toast(`Added «${d.spanish.trim()}»`)
          onClose()
        }
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!initial) return
    const e = await deleteEntry(initial.id)
    onClose()
    if (e) toast(`Deleted «${e.spanish}»`, { label: 'Undo', run: () => void restoreEntry(e) })
  }

  const cyrillic = hasCyrillic(draft.spanish)
  const fixed = cyrillic ? fixLookalikes(draft.spanish) : null

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void save(false)
      }}
      className="animate-sheet flex max-h-[92dvh] flex-col rounded-t-[28px] bg-surface shadow-card md:max-h-[88dvh] md:rounded-[28px]"
    >
      {/* iOS-style header: actions stay visible above the keyboard */}
      <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl px-3 font-medium text-ink-soft hover:bg-surface-2">
          Cancel
        </button>
        <h2 className="font-serif text-lg font-semibold">{initial ? 'Edit word' : 'New word'}</h2>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-xl px-3 font-semibold text-primary hover:bg-primary-soft disabled:opacity-50"
        >
          {initial ? 'Save' : 'Add'}
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5">
        {added.length > 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-sm font-medium text-success">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Added {added.length === 1 ? `«${added[0]}»` : `${added.length} words: ${added.slice(0, 4).join(', ')}${added.length > 4 ? '…' : ''}`}
            </span>
          </p>
        )}

        {/* Spanish */}
        <div>
          <div className="flex items-end justify-between">
            <label htmlFor="f-es" className="label">
              Spanish
            </label>
            <div className="mb-1 flex items-center gap-1">
              <Suggest draft={draft} to="es" onResult={(v) => set({ spanish: v })} />
              {canSpeak && draft.spanish.trim() && (
                <button
                  type="button"
                  onClick={() => speak(spokenForm(draft))}
                  className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-surface-2"
                  aria-label="Pronounce"
                >
                  <Volume2 className="size-5" />
                </button>
              )}
            </div>
          </div>
          <input
            id="f-es"
            ref={spanishRef}
            value={draft.spanish}
            onChange={(e) => {
              set({ spanish: e.target.value })
              setError('')
            }}
            lang="es"
            data-autofocus={!initial || undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="e.g. la casa, hablar, ¿Qué tal?"
            aria-invalid={!!error}
            aria-describedby="f-es-hint"
            className="input font-serif text-xl!"
          />
          <AccentBar target={spanishRef} value={draft.spanish} onChange={(v) => set({ spanish: v })} />
          <div id="f-es-hint" className="space-y-2 empty:hidden">
            {error && <Notice tone="danger">{error}</Notice>}
            {cyrillic && fixed !== null && (
              <Notice tone="warn" action={{ label: 'Fix', run: () => set({ spanish: fixed }) }}>
                Some letters are Cyrillic but look Latin. That breaks search and checking.
              </Notice>
            )}
            {cyrillic && fixed === null && (
              <Notice
                tone="warn"
                action={
                  draft.bg
                    ? undefined
                    : { label: 'Move to Bulgarian', run: () => set({ bg: draft.spanish, spanish: '' }) }
                }
              >
                This looks like Bulgarian.
              </Notice>
            )}
            {duplicates.length > 0 && (
              <Notice tone="info" action={{ label: 'Open', run: () => onOpenEntry(duplicates[0].id) }}>
                Already in your notebook: <b lang="es">{headword(duplicates[0])}</b>
                {duplicates[0].bg ? ` — ${duplicates[0].bg}` : ''}
              </Notice>
            )}
          </div>
        </div>

        {/* Type */}
        <fieldset>
          <legend className="label">Type</legend>
          <div className="flex flex-wrap gap-2">
            {types.map((t) => (
              <Chip key={t} pressed={draft.type === t} onClick={() => set({ type: t })}>
                {typeLabels[t]}
              </Chip>
            ))}
          </div>
        </fieldset>

        {draft.type === 'noun' && (
          <fieldset>
            <legend className="label">Article</legend>
            <div className="flex flex-wrap gap-2">
              {genders.map((g) => (
                <Chip
                  key={g.label}
                  pressed={draft.gender === g.gender && draft.article === g.article}
                  onClick={() =>
                    draft.gender === g.gender && draft.article === g.article
                      ? set({ gender: undefined, article: undefined })
                      : set({ gender: g.gender, article: g.article })
                  }
                  tone={g.gender === 'f' ? 'fem' : g.gender === 'mf' ? 'accent' : 'masc'}
                >
                  {g.label}
                </Chip>
              ))}
            </div>
          </fieldset>
        )}

        {showFeminine && (
          <Field id="f-fem" label={draft.type === 'noun' ? 'Feminine form (optional)' : 'Feminine form'}>
            <input
              id="f-fem"
              value={draft.feminine ?? ''}
              onChange={(e) => set({ feminine: e.target.value })}
              lang="es"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={draft.type === 'noun' ? 'e.g. médica, profesora' : 'e.g. española, simpática'}
              className="input"
            />
          </Field>
        )}

        {/* Translations */}
        <TranslationField id="f-bg" label="Bulgarian" lang="bg" value={draft.bg ?? ''} onChange={(v) => set({ bg: v })} draft={draft} />
        <TranslationField id="f-en" label="English" lang="en" value={draft.en ?? ''} onChange={(v) => set({ en: v })} draft={draft} />

        {/* Lesson */}
        {lessons.length > 0 && (
          <Field id="f-lesson" label="Lesson">
            <select
              id="f-lesson"
              value={draft.lessonId ?? ''}
              onChange={(e) => set({ lessonId: e.target.value || undefined })}
              className="input appearance-none"
            >
              <option value="">No lesson</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </Field>
        )}

        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="flex min-h-11 items-center gap-1.5 font-semibold text-primary"
        >
          <ChevronDown className={`size-5 transition ${more ? 'rotate-180' : ''}`} aria-hidden="true" />
          {more ? 'Fewer details' : 'Example, plural, notes, tags'}
        </button>

        {more && (
          <div className="animate-fade space-y-5">
            <Field id="f-ex-es" label="Example (Spanish)">
              <textarea
                id="f-ex-es"
                ref={exampleRef}
                rows={2}
                value={draft.exampleEs ?? ''}
                onChange={(e) => set({ exampleEs: e.target.value })}
                lang="es"
                autoCorrect="off"
                spellCheck={false}
                placeholder="e.g. Mi casa es grande."
                className="input resize-none"
              />
              <AccentBar target={exampleRef} value={draft.exampleEs ?? ''} onChange={(v) => set({ exampleEs: v })} />
            </Field>
            <Field id="f-ex-bg" label="Example (Bulgarian)">
              <input
                id="f-ex-bg"
                value={draft.exampleBg ?? ''}
                onChange={(e) => set({ exampleBg: e.target.value })}
                lang="bg"
                className="input"
              />
            </Field>
            <Field id="f-plural" label="Plural">
              <input
                id="f-plural"
                value={draft.plural ?? ''}
                onChange={(e) => set({ plural: e.target.value })}
                lang="es"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="e.g. las casas"
                className="input"
              />
            </Field>
            <Field id="f-tags" label="Tags (comma separated)">
              <input
                id="f-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                autoCapitalize="off"
                placeholder="e.g. family, food"
                className="input"
              />
            </Field>
            <Field id="f-notes" label="Notes">
              <textarea
                id="f-notes"
                rows={3}
                value={draft.notes ?? ''}
                onChange={(e) => set({ notes: e.target.value })}
                placeholder="Irregular? A trap to remember? Write it here."
                className="input resize-none"
              />
            </Field>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-2">
          {!initial && (
            <button
              type="button"
              onClick={() => void save(true)}
              disabled={saving}
              className="min-h-12 rounded-2xl border border-line bg-surface font-semibold text-ink hover:bg-surface-2"
            >
              Add & next word
            </button>
          )}
          {initial && (
            <button
              type="button"
              onClick={() => void remove()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl font-semibold text-danger hover:bg-surface-2"
            >
              <Trash2 className="size-5" aria-hidden="true" /> Delete word
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
    </div>
  )
}

function TranslationField({
  id,
  label,
  lang,
  value,
  onChange,
  draft,
}: {
  id: string
  label: string
  lang: 'bg' | 'en'
  value: string
  onChange: (v: string) => void
  draft: EntryDraft
}) {
  return (
    <div>
      <div className="flex items-end justify-between">
        <label htmlFor={id} className="label">
          {label}
        </label>
        <div className="mb-1">
          <Suggest draft={draft} to={lang} onResult={onChange} />
        </div>
      </div>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        lang={lang}
        autoComplete="off"
        placeholder={lang === 'bg' ? 'напр. къща' : 'e.g. house'}
        className="input"
      />
    </div>
  )
}

/** "Suggest" button: fills an empty field from another one with a free online translation. */
function Suggest({ draft, to, onResult }: { draft: EntryDraft; to: TLang; onResult: (v: string) => void }) {
  const [busy, setBusy] = useState(false)
  const current = to === 'es' ? draft.spanish : to === 'bg' ? draft.bg : draft.en
  const sources: [TLang, string | undefined][] = [
    ['es', draft.spanish],
    ['bg', draft.bg],
    ['en', draft.en],
  ]
  const source = sources.find(([l, v]) => l !== to && v?.trim() && !(l === 'es' && hasCyrillic(v)))
  if (current?.trim() || !source) return null

  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        const r = await suggestTranslation(source[1]!, source[0], to)
        setBusy(false)
        if (r) onResult(r)
        else toast(navigator.onLine ? 'No suggestion found. Type it yourself.' : "You're offline. Suggestions need internet.")
      }}
      className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-sm font-semibold text-primary hover:bg-primary-soft"
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
      Suggest
    </button>
  )
}

function Chip({
  pressed,
  onClick,
  children,
  tone = 'ink',
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
  tone?: 'ink' | 'masc' | 'fem' | 'accent'
}) {
  const on = {
    ink: 'border-ink bg-ink text-paper',
    masc: 'border-masc bg-masc text-paper',
    fem: 'border-fem bg-fem text-on-primary',
    accent: 'border-accent bg-accent text-ink',
  }[tone]
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-10 rounded-full border px-4 text-[15px] font-semibold transition ${pressed ? on : 'border-line bg-surface text-ink-soft'}`}
    >
      {children}
    </button>
  )
}

function Notice({
  tone,
  children,
  action,
}: {
  tone: 'warn' | 'info' | 'danger'
  children: ReactNode
  action?: { label: string; run: () => void }
}) {
  const style = {
    warn: 'bg-accent-soft text-ink',
    info: 'bg-surface-2 text-ink',
    danger: 'bg-fem-soft text-danger',
  }[tone]
  return (
    <div className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${style}`}>
      {tone !== 'info' && <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />}
      <span className="flex-1">{children}</span>
      {action && (
        <button type="button" onClick={action.run} className="min-h-9 shrink-0 rounded-lg px-2.5 font-semibold text-primary hover:bg-surface">
          {action.label}
        </button>
      )}
    </div>
  )
}
