import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Check, ChevronDown, Loader2, Sparkles, Trash2, Volume2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { autoDetails, splitArticle, withAutoDetails } from '../lib/autoDetails'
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
import { analyze, summaryLine, type WordInfo } from '../lib/grammar'
import { useOnline } from '../lib/online'
import { usePrefs, type StudyLang } from '../lib/prefs'
import { loadDraft, saveDraft } from '../lib/draft'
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

const langName = { bg: 'Bulgarian', en: 'English' } as const
const genderWord = { m: 'masculine', f: 'feminine', mf: 'masculine or feminine' } as const

function toDraft(e: Entry): EntryDraft {
  const { spanish, en, bg, type, gender, article, feminine, plural, exampleEs, exampleEn, exampleBg, notes, tags, lessonId } = e
  return { spanish, en, bg, type, gender, article, feminine, plural, exampleEs, exampleEn, exampleBg, notes, tags, lessonId }
}

/**
 * Add or edit a word. Only the Spanish is required: the kind of word, its gender and article are worked out as you
 * type (tap "Change" to set them yourself), and the translation is suggested when online.
 */
export function EntryForm({
  initial,
  lessonId,
  focusField,
  onClose,
  onDeleted,
  onOpenWord,
}: {
  initial?: Entry
  lessonId?: string
  /** id of the field to start in (from the word page: "f-bg", "f-ex-es"…). */
  focusField?: string
  onClose: () => void
  onDeleted?: () => void
  /** Shows a word's page (the duplicate notice, "See details" after adding). */
  onOpenWord: (id: string) => void
}) {
  const { studyLang } = usePrefs()
  const other: StudyLang = studyLang === 'bg' ? 'en' : 'bg'
  const online = useOnline()
  // A new word that was being typed when the app closed comes back (see lib/draft).
  const [restored] = useState(() => (initial ? null : loadDraft()))
  const [draft, setDraft] = useState<EntryDraft>(() =>
    initial ? toDraft(initial) : restored ? { ...restored.draft, lessonId: lessonId ?? restored.draft.lessonId } : emptyDraft(lessonId),
  )
  const [showRestored, setShowRestored] = useState(!!restored)
  // New words: type and gender follow what the app works out, until the learner taps "Change".
  const [manual, setManual] = useState(!!initial || !!restored?.manual)
  const [tagsText, setTagsText] = useState(() => (initial ? initial.tags.join(', ') : (restored?.tags ?? '')))
  const [more, setMore] = useState(() => {
    if (focusField && /^f-(ex|plural|tags|notes|lesson)/.test(focusField)) return true
    if (!initial) return false
    return !!(initial.plural || initial.exampleEs || initial.notes || initial.tags.length || initial.exampleBg)
  })
  const [error, setError] = useState('')
  const [added, setAdded] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  // The translation the app filled in by itself (shown as "Suggested · check it" until the learner changes it).
  const [autoTr, setAutoTr] = useState<string | null>(null)
  const [trTouched, setTrTouched] = useState(() => !!initial || !!restored?.draft[studyLang]?.trim())
  const [trBusy, setTrBusy] = useState(false)
  const autoTrRef = useRef<string | null>(null)
  const spanishRef = useRef<HTMLInputElement>(null)
  const exampleRef = useRef<HTMLTextAreaElement>(null)

  const set = (patch: Partial<EntryDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const duplicates = useLiveQuery(() => findDuplicates(autoDetails(draft.spanish).spanish, initial?.id), [draft.spanish, initial?.id]) ?? []
  const lessons = useLiveQuery(() => db.lessons.orderBy('date').reverse().toArray(), []) ?? []

  // What will be saved, and what the app knows about it.
  const finalDraft = useMemo(() => (manual ? splitArticle(draft) : withAutoDetails(draft)), [manual, draft])
  const auto = useMemo(() => autoDetails(draft.spanish), [draft.spanish])
  const info = useMemo(() => (finalDraft.spanish.trim() ? analyze(finalDraft) : undefined), [finalDraft])
  const bareSpanish = auto.spanish

  useEffect(() => {
    if (focusField) document.getElementById(focusField)?.focus()
  }, [focusField])

  // Keep the unfinished new word on the phone while typing.
  useEffect(() => {
    if (!initial) saveDraft({ draft, tags: tagsText, manual, at: Date.now() })
  }, [initial, draft, tagsText, manual])

  function startOver() {
    saveDraft(null)
    setDraft(emptyDraft(lessonId))
    setTagsText('')
    setManual(false)
    setTrTouched(false)
    setAutoTr(null)
    autoTrRef.current = null
    setShowRestored(false)
    spanishRef.current?.focus()
  }

  // Suggest the translation in the study language while the learner types (online, free, only the word is sent).
  useEffect(() => {
    if (trTouched) return
    // Drops a suggestion made for an earlier spelling of the word.
    const dropOld = () => {
      setDraft((d) => (d[studyLang] && d[studyLang] === autoTrRef.current ? { ...d, [studyLang]: undefined } : d))
      autoTrRef.current = null
      setAutoTr(null)
    }
    const es = bareSpanish.trim()
    if (es.length < 2 || hasCyrillic(es)) return dropOld()
    if (!online) return
    let live = true
    const t = setTimeout(async () => {
      setTrBusy(true)
      const r = await suggestTranslation(es, 'es', studyLang)
      if (!live) return
      setTrBusy(false)
      if (!r) return dropOld()
      autoTrRef.current = r
      setAutoTr(r)
      setDraft((d) => ({ ...d, [studyLang]: r }))
    }, 700)
    return () => {
      live = false
      clearTimeout(t)
      setTrBusy(false)
    }
  }, [bareSpanish, online, trTouched, studyLang])

  const showFeminine =
    finalDraft.type === 'adjective' || (finalDraft.type === 'noun' && finalDraft.gender === 'm' && !finalDraft.article)

  function takeOver() {
    // Start from what the app worked out, so "Change" never loses it.
    setDraft((d) => ({
      ...d,
      type: auto.type,
      gender: auto.type === 'noun' ? auto.gender : undefined,
      article: auto.article,
      feminine: d.feminine || auto.feminine,
    }))
    setManual(true)
  }

  async function save(another: boolean) {
    if (!draft.spanish.trim()) {
      setError('Write the Spanish word first.')
      spanishRef.current?.focus()
      return
    }
    setSaving(true)
    const d: EntryDraft = { ...finalDraft, tags: tagsText.split(',') }
    try {
      if (initial) {
        await updateEntry(initial.id, d)
        toast('Changes saved')
        onClose()
      } else {
        const id = await addEntry(d)
        saveDraft(null)
        setShowRestored(false)
        const name = headword({ spanish: d.spanish.trim(), feminine: d.feminine?.trim() })
        if (another) {
          setAdded((a) => [name, ...a])
          setDraft({ ...emptyDraft(d.lessonId) })
          setManual(false)
          setTrTouched(false)
          setAutoTr(null)
          autoTrRef.current = null
          setError('')
          spanishRef.current?.focus()
        } else {
          toast(`Added «${name}»`, { label: 'See details', run: () => onOpenWord(id) })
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
    if (onDeleted) onDeleted()
    else onClose()
    if (e) toast(`Deleted «${e.spanish}»`, { label: 'Undo', run: () => void restoreEntry(e) })
  }

  const cyrillic = hasCyrillic(draft.spanish)
  const fixed = cyrillic ? fixLookalikes(draft.spanish) : null
  const suggested = !!autoTr && draft[studyLang] === autoTr

  const translationField = (lang: StudyLang) => (
    <TranslationField
      key={lang}
      id={`f-${lang}`}
      lang={lang}
      value={draft[lang] ?? ''}
      onChange={(v) => {
        set({ [lang]: v })
        if (lang === studyLang) setTrTouched(true)
      }}
      draft={finalDraft}
      busy={lang === studyLang && trBusy && !draft[lang]}
      suggested={lang === studyLang && suggested}
      onClear={() => {
        set({ [lang]: undefined })
        setTrTouched(true)
      }}
      hint={
        lang === studyLang && !draft[lang]?.trim() && !trBusy
          ? `Optional. With a ${langName[lang]} translation the word also comes up in Review.`
          : undefined
      }
    />
  )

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
        {showRestored && (
          <Notice tone="info" action={{ label: 'Clear', run: startOver }}>
            Your unfinished word is back.
          </Notice>
        )}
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
                  onClick={() => speak(spokenForm(finalDraft))}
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
            {!initial && !draft.spanish.trim() && !error && (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Only the Spanish is needed. Type it with its article if you know it (la casa); the rest is worked out for you.
              </p>
            )}
            {cyrillic && fixed !== null && (
              <Notice tone="warn" action={{ label: 'Fix', run: () => set({ spanish: fixed }) }}>
                Some letters are Cyrillic but look Latin. That breaks search and checking.
              </Notice>
            )}
            {cyrillic && fixed === null && (
              <Notice
                tone="warn"
                action={draft.bg ? undefined : { label: 'Move to Bulgarian', run: () => set({ bg: draft.spanish, spanish: '' }) }}
              >
                This looks like Bulgarian.
              </Notice>
            )}
            {duplicates.length > 0 && (
              <Notice tone="info" action={{ label: 'Open', run: () => onOpenWord(duplicates[0].id) }}>
                Already in your notebook: <b lang="es">{headword(duplicates[0])}</b>
                {duplicates[0].bg ? ` — ${duplicates[0].bg}` : ''}
              </Notice>
            )}
          </div>
        </div>

        {/* What the app worked out (new words), or the chips to set it yourself */}
        {!manual && info && !cyrillic && <AutoPreview info={info} sure={auto.typeSure} onChange={takeOver} />}

        {manual && (
          <>
            <fieldset>
              <legend className="label">Kind of word</legend>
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
                      pressed={finalDraft.gender === g.gender && finalDraft.article === g.article}
                      onClick={() =>
                        finalDraft.gender === g.gender && finalDraft.article === g.article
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
            {info && summaryLine(info) && (
              <p className="-mt-2 text-sm text-ink-soft">
                <span lang="es">{summaryLine(info)}</span>
              </p>
            )}
          </>
        )}

        {manual && showFeminine && (
          <Field id="f-fem" label={finalDraft.type === 'noun' ? 'Feminine form (optional)' : 'Feminine form'}>
            <input
              id="f-fem"
              value={draft.feminine ?? ''}
              onChange={(e) => set({ feminine: e.target.value })}
              lang="es"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={finalDraft.type === 'noun' ? 'e.g. médica, profesora' : 'e.g. española, simpática'}
              className="input"
            />
          </Field>
        )}

        {/* Translations: the study language up front; the other one too when editing */}
        {translationField(studyLang)}
        {(initial || more) && translationField(other)}

        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="flex min-h-11 items-center gap-1.5 font-semibold text-primary"
        >
          <ChevronDown className={`size-5 transition ${more ? 'rotate-180' : ''}`} aria-hidden="true" />
          {more ? 'Fewer details' : initial ? 'Example, plural, notes, tags' : `More: ${langName[other]}, example, lesson, notes`}
        </button>

        {more && (
          <div className="animate-fade space-y-5">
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
            <Field id="f-plural" label="Plural (only if it's unusual)">
              <input
                id="f-plural"
                value={draft.plural ?? ''}
                onChange={(e) => set({ plural: e.target.value })}
                lang="es"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={info?.noun?.plural ? `Worked out: ${info.noun.plural.def}` : 'e.g. las casas'}
                className="input"
              />
            </Field>
            <Field id="f-tags" label="Topics (comma separated)">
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
                placeholder="A trap to remember? Your teacher's tip? Write it here."
                className="input resize-none"
              />
            </Field>
          </div>
        )}

        {!more && !initial && lessons.length > 0 && draft.lessonId && (
          <p className="-mt-3 text-sm text-ink-soft">
            Goes into <span className="font-semibold text-ink">{lessons.find((l) => l.id === draft.lessonId)?.title}</span>
          </p>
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

/** "Noun · feminine — la casa → las casas", worked out as the learner types. */
function AutoPreview({ info, sure, onChange }: { info: WordInfo; sure: boolean; onChange: () => void }) {
  const n = info.noun
  const title = [
    typeLabels[info.type],
    n?.gender ? `${genderWord[n.gender]}${n.genderSure ? '' : ' (probably)'}` : n ? 'gender not sure' : undefined,
    info.verb ? (info.verb.regular ? 'regular' : 'irregular') : undefined,
  ]
    .filter(Boolean)
    .join(' · ')
  const line = summaryLine(info)
  return (
    <div className="animate-fade -mt-1 flex items-start gap-3 rounded-2xl bg-surface-2 px-4 py-3" aria-live="polite">
      <Sparkles className="mt-0.5 size-[18px] shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {title}
          {!sure && <span className="font-normal text-ink-soft"> (best guess)</span>}
        </p>
        {line && (
          <p className="mt-0.5 text-sm text-ink-soft" lang="es">
            {line.replace(/^(Regular|Irregular)[^·]*· /, '')}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onChange}
        className="-my-0.5 min-h-10 shrink-0 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-primary"
      >
        Change
      </button>
    </div>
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
  lang,
  value,
  onChange,
  draft,
  busy,
  suggested,
  onClear,
  hint,
}: {
  id: string
  lang: StudyLang
  value: string
  onChange: (v: string) => void
  draft: EntryDraft
  busy?: boolean
  suggested?: boolean
  onClear: () => void
  hint?: string
}) {
  return (
    <div>
      <div className="flex items-end justify-between">
        <label htmlFor={id} className="label">
          {langName[lang]}
        </label>
        <div className="mb-1 flex items-center">
          {busy ? (
            <span className="inline-flex min-h-9 items-center gap-1 px-2.5 text-sm text-ink-soft">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Looking it up…
            </span>
          ) : suggested ? (
            <span className="inline-flex min-h-9 items-center gap-1 px-1 text-sm font-medium text-ink-soft">
              <Sparkles className="size-4 text-primary" aria-hidden="true" /> Suggested · check it
            </span>
          ) : (
            <Suggest draft={draft} to={lang} onResult={onChange} />
          )}
        </div>
      </div>
      <div className="relative">
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          lang={lang}
          autoComplete="off"
          placeholder={lang === 'bg' ? 'напр. къща' : 'e.g. house'}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`input ${suggested ? 'pr-12' : ''}`}
        />
        {suggested && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear the suggestion"
            className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink-soft hover:bg-surface-2"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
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
        <button type="button" onClick={action.run} className="min-h-9 shrink-0 rounded-full bg-surface px-3.5 font-semibold text-primary shadow-card hover:brightness-95">
          {action.label}
        </button>
      )}
    </div>
  )
}
