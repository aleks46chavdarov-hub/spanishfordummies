import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, ExternalLink, Loader2, Pencil, Sparkles, Volume2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { VerbGroup } from '../lib/conjugate'
import { db, type Entry } from '../lib/db'
import { articleOf, headword, patchEntry, spokenForm, typeLabels } from '../lib/entries'
import { analyze } from '../lib/grammar'
import { lessonDateLabel } from '../lib/lessons'
import { useOnline } from '../lib/online'
import { usePrefs, type StudyLang } from '../lib/prefs'
import { statusByEntry, statusLabels, statusOf, type Status } from '../lib/progress'
import { canSpeak, speak } from '../lib/speech'
import { toast } from '../lib/toast'
import { suggestTranslation } from '../lib/translate'
import { Block, ExampleBlock, GrammarBlocks } from './WordGrammar'

const langName = { bg: 'Bulgarian', en: 'English' } as const

/**
 * Everything about one word, worked out on the phone: gender and articles, singular and plural, the forms of an
 * adjective, a verb's present tense (regular or not, with the odd parts marked) and a simple example sentence.
 */
export function WordDetails({
  entryId,
  onClose,
  onEdit,
  onGo,
}: {
  entryId: string
  onClose: () => void
  /** Opens the edit form; `focus` names the field to start in. */
  onEdit: (focus?: string) => void
  /** Closes the sheet and goes to a page. */
  onGo: (to: string) => void
}) {
  const { studyLang } = usePrefs()
  // null: the word is gone (deleted elsewhere); undefined: still loading.
  const e = useLiveQuery(async () => (await db.entries.get(entryId)) ?? null, [entryId])
  const status = useLiveQuery(async () => statusOf(statusByEntry(await db.cards.where('entryId').equals(entryId).toArray()), entryId), [entryId])
  const lesson = useLiveQuery(async () => (e?.lessonId ? ((await db.lessons.get(e.lessonId)) ?? null) : null), [e?.lessonId])
  const info = useMemo(() => (e ? analyze(e) : undefined), [e])

  return (
    <div className="animate-sheet flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-card md:max-h-[88dvh] md:rounded-[28px]">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
        <button onClick={onClose} className="min-h-11 rounded-xl px-3 font-medium text-ink-soft hover:bg-surface-2">
          Close
        </button>
        <h2 className="font-serif text-lg font-semibold">Word</h2>
        <button
          onClick={() => onEdit()}
          disabled={!e}
          className="min-h-11 rounded-xl px-3 font-semibold text-primary hover:bg-primary-soft disabled:opacity-50"
        >
          Edit
        </button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5">
        {!e || !info ? (
          e === null ? (
            <p className="py-10 text-center text-ink-soft">This word is no longer in your notebook.</p>
          ) : (
            <DetailsSkeleton />
          )
        ) : (
          <>
            <Hero e={e} status={status} studyLang={studyLang} onEdit={onEdit} />
            <GrammarBlocks
              info={info}
              onSetGender={(gender) => void patchEntry(e.id, { gender }).then(() => toast('Gender saved'))}
              onPractiseVerb={info.verb ? () => onGo(`/practice/verbs?group=${verbFilter(info.verb!.conj)}`) : undefined}
            />
            <ExampleBlock e={e} studyLang={studyLang} onWrite={() => onEdit('f-ex-es')} />

            {e.notes && (
              <Block title="Your notes">
                <p className="whitespace-pre-wrap text-[16px] leading-relaxed">{e.notes}</p>
              </Block>
            )}

            <Block title="In your notebook">
              <dl className="space-y-3 text-[15px]">
                {lesson && (
                  <div>
                    <dt className="sr-only">Lesson</dt>
                    <dd>
                      <button
                        onClick={() => onGo(`/lessons/${lesson.id}`)}
                        className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left hover:bg-surface-2"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{lesson.title}</span>
                          <span className="block text-sm text-ink-soft">From your lesson · {lessonDateLabel(lesson.date)}</span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                      </button>
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">Added</dt>
                  <dd className="font-medium">{dateLabel(e.createdAt)}</dd>
                </div>
                {e.tags.length > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="pt-1 text-ink-soft">Topics</dt>
                    <dd className="flex flex-wrap justify-end gap-1.5">
                      {e.tags.map((t) => (
                        <button
                          key={t}
                          onClick={() => onGo(`/notebook?tag=${encodeURIComponent(t)}`)}
                          className="min-h-9 rounded-full bg-surface-2 px-3 text-sm font-semibold text-ink-soft"
                        >
                          #{t}
                        </button>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </Block>

            <Block title="Look it up">
              <div className="grid gap-2 sm:grid-cols-2">
                <LookUp href={`https://dle.rae.es/${encodeURIComponent(e.spanish)}`} title="RAE" text="Spanish dictionary" />
                <LookUp
                  href={`https://www.wordreference.com/es/en/translation.asp?spen=${encodeURIComponent(e.spanish)}`}
                  title="WordReference"
                  text="With English"
                />
              </div>
            </Block>

            <button
              onClick={() => onEdit()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface font-semibold text-ink hover:bg-surface-2"
            >
              <Pencil className="size-[18px]" aria-hidden="true" /> Edit word
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** The Verb trainer group to practise for this verb. */
function verbFilter(c: { group: VerbGroup; reflexive: boolean }): string {
  return c.reflexive && c.group === 'regular' ? 'reflexive' : c.group
}

const dateLabel = (ms: number) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(ms)

const statusStyle: Record<Status, string> = {
  new: 'bg-surface-2 text-ink-soft',
  learning: 'bg-accent-soft text-ink',
  known: 'bg-success-soft text-success',
}

function Hero({ e, status, studyLang, onEdit }: { e: Entry; status?: Status; studyLang: StudyLang; onEdit: (focus?: string) => void }) {
  const other: StudyLang = studyLang === 'bg' ? 'en' : 'bg'
  const primary = e[studyLang]
  const secondary = e[other]
  return (
    <section className="px-1">
      <div className="flex items-center gap-2 text-[13px] font-semibold">
        <span className="rounded-full bg-surface-2 px-2.5 py-1 uppercase tracking-[0.08em] text-ink-soft">{typeLabels[e.type]}</span>
        {status && <span className={`rounded-full px-2.5 py-1 ${statusStyle[status]}`}>{statusLabels[status]}</span>}
      </div>
      <div className="mt-3 flex items-start gap-3">
        <h3 lang="es" className="min-w-0 flex-1 font-serif text-[34px] font-semibold leading-[1.15] [overflow-wrap:anywhere]">
          <Headword e={e} />
        </h3>
        {canSpeak && (
          <button
            onClick={() => speak(spokenForm(e))}
            aria-label={`Pronounce ${e.spanish}`}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary transition active:scale-95"
          >
            <Volume2 className="size-6" />
          </button>
        )}
      </div>
      {primary && (
        <p lang={studyLang} className="mt-2 text-[20px] font-medium leading-snug">
          {primary}
        </p>
      )}
      {secondary && (
        <p lang={other} className={`${primary ? 'mt-0.5 text-[16px] text-ink-soft' : 'mt-2 text-[18px]'}`}>
          {secondary}
        </p>
      )}
      {!primary && <AddTranslation e={e} lang={studyLang} onEdit={() => onEdit(studyLang === 'bg' ? 'f-bg' : 'f-en')} />}
    </section>
  )
}

/** "la casa", "el médico / la médica", "el/la estudiante", with the article in its gender colour. */
function Headword({ e }: { e: Entry }) {
  const art = articleOf(e)
  const tone = (a: string) => (a === 'la' || a === 'las' || (e.gender === 'f' && a === 'el') ? 'text-fem' : 'text-masc')
  if (!art) return <>{headword(e)}</>
  // Each "article + word" stays on one line; a long pair breaks at the slash.
  const pair = (a: ReactNode, w: string) => (
    <span className="whitespace-nowrap">
      {a} {w}
    </span>
  )
  if (art === 'el/la') {
    return e.feminine ? (
      <>
        {pair(<span className="text-masc">el</span>, e.spanish)} / {pair(<span className="text-fem">la</span>, e.feminine)}
      </>
    ) : (
      pair(<span className="text-ink-soft">el/la</span>, e.spanish)
    )
  }
  return e.feminine ? (
    <>
      {pair(<span className={tone(art)}>{art}</span>, e.spanish)} / {e.feminine}
    </>
  ) : (
    pair(<span className={tone(art)}>{art}</span>, e.spanish)
  )
}

/** No translation in the study language yet: suggest one (free, online), or write it. */
function AddTranslation({ e, lang, onEdit }: { e: Entry; lang: StudyLang; onEdit: () => void }) {
  const online = useOnline()
  const [busy, setBusy] = useState(false)
  const [suggestion, setSuggestion] = useState<string | null>(null)

  async function suggest() {
    setBusy(true)
    const r = await suggestTranslation(e.spanish, 'es', lang)
    setBusy(false)
    if (r) setSuggestion(r)
    else toast(navigator.onLine ? 'No suggestion found. Write it yourself.' : "You're offline. Suggestions need internet.")
  }

  return (
    <div className="mt-3 rounded-2xl bg-accent-soft p-4">
      {suggestion ? (
        <>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-soft">
            <Sparkles className="size-4" aria-hidden="true" /> Suggested {langName[lang]} · check it
          </p>
          <p lang={lang} className="mt-1 text-[20px] font-semibold">
            {suggestion}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() =>
                void patchEntry(e.id, lang === 'bg' ? { bg: suggestion } : { en: suggestion }).then(() => toast('Translation saved'))
              }
              className="min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary"
            >
              Keep it
            </button>
            <button onClick={onEdit} className="min-h-10 rounded-full border border-line bg-surface px-4 text-sm font-semibold">
              Write my own
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed">
            No {langName[lang]} translation yet. Add it to see this word in Review.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {online && (
              <button
                onClick={() => void suggest()}
                disabled={busy}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-70"
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
                Suggest one
              </button>
            )}
            <button onClick={onEdit} className="min-h-10 rounded-full border border-line bg-surface px-4 text-sm font-semibold">
              Write it
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function LookUp({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-12 items-center gap-2 rounded-2xl border border-line px-4 py-2 hover:bg-surface-2"
    >
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-ink-soft"> · {text}</span>
      </span>
      <ExternalLink className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

function DetailsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-6 w-28 animate-pulse rounded-full bg-surface-2" />
      <div className="h-10 w-3/5 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-6 w-2/5 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-48 animate-pulse rounded-3xl bg-surface-2" />
    </div>
  )
}
