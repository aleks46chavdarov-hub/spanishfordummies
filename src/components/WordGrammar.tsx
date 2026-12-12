import { ArrowRight, Lightbulb, Loader2, RefreshCw, Volume2, Check, Languages } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Entry } from '../lib/db'
import { saveExample } from '../lib/entries'
import { findExamples, type Example } from '../lib/examples'
import { exampleQuery, pluralOf, type AdjectiveInfo, type NounInfo, type VerbInfo, type WordInfo } from '../lib/grammar'
import { useOnline } from '../lib/online'
import type { StudyLang } from '../lib/prefs'
import { canSpeak, speak } from '../lib/speech'
import { toast } from '../lib/toast'
import { suggestTranslation } from '../lib/translate'

/** A titled block inside the word page. */
export function Block({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-soft">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Tip({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2.5 rounded-2xl bg-success-soft p-3.5 text-[15px] leading-relaxed">
      <Lightbulb className="mt-0.5 size-[18px] shrink-0 text-success" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

const cell = 'px-3 py-2.5 align-top'

// ─── Nouns ──────────────────────────────────────────────────────────────────────────────────────────────────

const genderName = { m: 'Masculine', f: 'Feminine', mf: 'Masculine or feminine' } as const

export function NounGrammar({ n, onSetGender }: { n: NounInfo; onSetGender?: (g: 'm' | 'f') => void }) {
  const chip =
    n.gender === 'f' ? 'bg-fem-soft text-fem' : n.gender === 'm' ? 'bg-masc-soft text-masc' : 'bg-accent-soft text-ink'
  const article = n.pluralOnly ? n.plural?.def.split(' ')[0] : n.singular.def.split(' ').slice(0, n.gender === 'mf' ? 3 : 1).join(' ')
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex h-9 min-w-12 items-center justify-center rounded-xl px-2.5 font-bold ${chip}`} lang="es">
            {n.gender ? article : '?'}
          </span>
          <p className="font-semibold">
            {n.gender ? genderName[n.gender] : 'Gender: not sure'}
            {n.gender && !n.genderSure && <span className="font-normal text-ink-soft"> (probably)</span>}
          </p>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{n.genderWhy}</p>
        {!n.genderSure && onSetGender && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">Know it? Set it:</span>
            <button onClick={() => onSetGender('m')} className="min-h-10 rounded-full bg-masc-soft px-4 font-semibold text-masc" lang="es">
              el
            </button>
            <button onClick={() => onSetGender('f')} className="min-h-10 rounded-full bg-fem-soft px-4 font-semibold text-fem" lang="es">
              la
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full border-collapse text-left text-[16px]">
          <thead>
            <tr className="bg-surface-2 text-[13px] text-ink-soft">
              <th scope="col" className={`${cell} w-px font-semibold`}>
                <span className="sr-only">Article</span>
              </th>
              {!n.pluralOnly && (
                <th scope="col" className={`${cell} font-semibold`}>
                  Singular
                </th>
              )}
              {n.plural && (
                <th scope="col" className={`${cell} font-semibold`}>
                  Plural
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr>
              <th scope="row" className={`${cell} text-[13px] font-semibold text-ink-soft`}>
                the
              </th>
              {!n.pluralOnly && (
                <td className={`${cell} font-semibold`} lang="es">
                  {n.singular.def}
                </td>
              )}
              {n.plural && (
                <td className={`${cell} font-semibold`} lang="es">
                  {n.plural.def}
                </td>
              )}
            </tr>
            <tr>
              <th scope="row" className={`${cell} text-[13px] font-semibold leading-snug text-ink-soft`}>
                a / some
              </th>
              {!n.pluralOnly && (
                <td className={cell} lang="es">
                  {n.singular.indef}
                </td>
              )}
              {n.plural && (
                <td className={cell} lang="es">
                  {n.plural.indef}
                </td>
              )}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-[15px] leading-relaxed text-ink-soft">
        {n.uncountable ? 'Usually used only in the singular.' : n.plural?.why}
      </p>

      {n.feminine && (
        <p className="text-[15px] leading-relaxed">
          <span className="font-semibold">For a woman: </span>
          <span lang="es">
            la {n.feminine} · las {pluralOf(n.feminine).plural}
          </span>
        </p>
      )}
      {n.contraction && (
        <p className="text-[15px] leading-relaxed">
          <span className="font-semibold">a + el = al, de + el = del: </span>
          <span lang="es">
            {n.contraction.al} · {n.contraction.del}
          </span>
        </p>
      )}
    </div>
  )
}

// ─── Adjectives ─────────────────────────────────────────────────────────────────────────────────────────────

export function AdjectiveGrammar({ a }: { a: AdjectiveInfo }) {
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full border-collapse text-left text-[16px]">
          <thead>
            <tr className="bg-surface-2 text-[13px] text-ink-soft">
              <th scope="col" className={`${cell} w-[34%]`}>
                <span className="sr-only">Gender</span>
              </th>
              <th scope="col" className={`${cell} font-semibold`}>
                Singular
              </th>
              <th scope="col" className={`${cell} font-semibold`}>
                Plural
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {a.sameForBoth ? (
              <tr>
                <th scope="row" className={`${cell} text-sm font-semibold text-ink-soft`}>
                  Masc. & fem.
                </th>
                <td className={`${cell} font-semibold`} lang="es">
                  {a.ms}
                </td>
                <td className={`${cell} font-semibold`} lang="es">
                  {a.mp}
                </td>
              </tr>
            ) : (
              <>
                <tr>
                  <th scope="row" className={`${cell} text-sm font-semibold text-ink-soft`}>
                    Masculine
                  </th>
                  <td className={`${cell} font-semibold`} lang="es">
                    {a.ms}
                  </td>
                  <td className={`${cell} font-semibold`} lang="es">
                    {a.mp}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className={`${cell} text-sm font-semibold text-ink-soft`}>
                    Feminine
                  </th>
                  <td className={`${cell} font-semibold`} lang="es">
                    {a.fs}
                  </td>
                  <td className={`${cell} font-semibold`} lang="es">
                    {a.fp}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[15px] leading-relaxed text-ink-soft">{a.why}</p>
    </div>
  )
}

// ─── Verbs ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Short pronoun labels, as in Spanish textbooks (one line each on a phone). */
const PRONOUNS = ['yo', 'tú', 'él / ella / usted', 'nosotros/as', 'vosotros/as', 'ellos/as, ustedes']

export function VerbGrammar({ v, onPractise }: { v: VerbInfo; onPractise?: () => void }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold ${v.regular ? 'bg-success-soft text-success' : 'bg-fem-soft text-fem'}`}
        >
          {v.regular ? 'Regular' : 'Irregular'}
        </span>
        <span className="font-semibold">{v.label.replace(/^(Regular|Irregular)( ·)? ?/, '') || v.label}</span>
      </div>
      <p className="text-[15px] leading-relaxed text-ink-soft">{v.why}</p>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full border-collapse text-left text-[16px]">
          <caption className="bg-surface-2 px-3 py-2 text-left text-[13px] font-semibold text-ink-soft">Present tense</caption>
          <tbody className="divide-y divide-line">
            {v.forms.map((f, i) => (
              <tr key={i}>
                <th scope="row" className={`${cell} w-px whitespace-nowrap text-sm font-medium text-ink-soft`} lang="es">
                  {PRONOUNS[i]}
                </th>
                <td className={`${cell} font-semibold`} lang="es">
                  {f.pronoun && `${f.pronoun} `}
                  {f.pre}
                  {f.odd && <mark className="rounded bg-transparent text-primary underline decoration-2 underline-offset-4">{f.odd}</mark>}
                  {f.post}
                  {v.rest && <span className="font-normal"> {v.rest}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {v.forms.some((f) => f.odd) && (
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-primary underline decoration-2 underline-offset-4">Underlined</span>: what isn’t regular.
        </p>
      )}
      {onPractise && (
        <button onClick={onPractise} className="flex min-h-11 items-center gap-1.5 font-semibold text-primary">
          Practise verbs like this <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** Everything about the grammar of a word, as one list of blocks. */
export function GrammarBlocks({
  info,
  onSetGender,
  onPractiseVerb,
}: {
  info: WordInfo
  onSetGender?: (g: 'm' | 'f') => void
  onPractiseVerb?: () => void
}) {
  const title = info.noun ? 'Gender & number' : info.verb ? 'How it changes' : info.adjective ? 'Its forms' : 'Good to know'
  if (!info.noun && !info.verb && !info.adjective && !info.notes.length) return null
  return (
    <Block title={title}>
      <div className="space-y-4">
        {info.noun && <NounGrammar n={info.noun} onSetGender={onSetGender} />}
        {info.adjective && <AdjectiveGrammar a={info.adjective} />}
        {info.verb && <VerbGrammar v={info.verb} onPractise={onPractiseVerb} />}
        {info.notes.map((n) => (
          <Tip key={n}>{n}</Tip>
        ))}
      </div>
    </Block>
  )
}

// ─── Example sentence ───────────────────────────────────────────────────────────────────────────────────────

/** The learner's own example, or a simple one from Tatoeba ("Another" shows the next; "Keep it" saves it). */
export function ExampleBlock({ e, studyLang, onWrite }: { e: Entry; studyLang: StudyLang; onWrite: () => void }) {
  const online = useOnline()
  const [found, setFound] = useState<Example[] | null>(null)
  const [i, setI] = useState(0)
  const [showMore, setShowMore] = useState(false)
  const [bg, setBg] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const { spanish, type, gender, article, feminine, plural } = e

  useEffect(() => {
    let live = true
    findExamples(exampleQuery({ spanish, type, gender, article, feminine, plural }))
      .then((l) => live && setFound(l))
      .catch(() => live && setFound([]))
    return () => {
      live = false
    }
  }, [spanish, type, gender, article, feminine, plural])

  const own = e.exampleEs ? { es: e.exampleEs, tr: studyLang === 'bg' ? (e.exampleBg ?? e.exampleEn) : (e.exampleEn ?? e.exampleBg) } : null
  const suggestions = (found ?? []).filter((x) => x.es !== e.exampleEs)
  const ex = suggestions.length ? suggestions[i % suggestions.length] : undefined

  async function translate(es: string) {
    setBusy(true)
    const r = await suggestTranslation(es, 'es', 'bg')
    setBusy(false)
    if (r) setBg((m) => ({ ...m, [es]: r }))
    else toast(navigator.onLine ? 'No translation found.' : "You're offline. Translations need internet.")
  }

  async function keep(x: Example) {
    await saveExample(e.id, { exampleEs: x.es, exampleEn: x.en, exampleBg: bg[x.es] })
    setShowMore(false)
    toast('Example saved with the word')
  }

  const sentence = (es: string, tr: string | undefined, extra?: ReactNode) => (
    <div className="flex items-start gap-1">
      {canSpeak && (
        <button
          onClick={() => speak(es)}
          aria-label={`Pronounce: ${es}`}
          className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-surface-2 active:text-primary"
        >
          <Volume2 className="size-5" />
        </button>
      )}
      <div className="min-w-0 pt-1.5">
        <p lang="es" className="font-serif text-[19px] font-semibold leading-snug">
          {es}
        </p>
        {tr && <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{tr}</p>}
        {extra}
      </div>
    </div>
  )

  const suggestion = ex && (
    <div className="animate-fade" key={ex.es}>
      {sentence(
        ex.es,
        ex.en,
        bg[ex.es] ? (
          <p className="text-[15px] leading-relaxed text-ink-soft" lang="bg">
            {bg[ex.es]}
          </p>
        ) : null,
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => void keep(ex)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary">
          <Check className="size-4" aria-hidden="true" /> Keep it
        </button>
        {suggestions.length > 1 && (
          <button
            onClick={() => setI((n) => n + 1)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold"
          >
            <RefreshCw className="size-4" aria-hidden="true" /> Another
          </button>
        )}
        {studyLang === 'bg' && !bg[ex.es] && online && (
          <button
            onClick={() => void translate(ex.es)}
            disabled={busy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Languages className="size-4" aria-hidden="true" />}
            In Bulgarian
          </button>
        )}
      </div>
      <p className="mt-3 text-xs text-ink-soft">
        Example from <span className="font-semibold">Tatoeba</span> ({i % suggestions.length + 1} of {suggestions.length})
      </p>
    </div>
  )

  return (
    <Block
      title={own ? 'Your example' : 'Example'}
      action={
        own && suggestions.length > 0 ? (
          <button onClick={() => setShowMore((s) => !s)} className="min-h-9 rounded-lg px-2 text-sm font-semibold text-primary" aria-expanded={showMore}>
            {showMore ? 'Hide' : 'More examples'}
          </button>
        ) : undefined
      }
    >
      {own ? (
        <>
          {sentence(own.es, own.tr)}
          {showMore && <div className="mt-4 border-t border-dashed border-line pt-4">{suggestion}</div>}
        </>
      ) : found === null ? (
        <div className="space-y-2" aria-hidden="true">
          <div className="h-5 w-4/5 animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-surface-2" />
        </div>
      ) : suggestion ? (
        suggestion
      ) : (
        <div>
          <p className="text-[15px] leading-relaxed text-ink-soft">No example for this word yet. Your teacher's sentence is the best one: add it.</p>
          <button onClick={onWrite} className="mt-2 min-h-11 font-semibold text-primary">
            Write an example
          </button>
        </div>
      )}
    </Block>
  )
}
