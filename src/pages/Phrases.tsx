import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus, Search, Volume2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, PageHeader, SectionTitle } from '../components/ui'
import { db } from '../lib/db'
import { addEntries, deleteEntries } from '../lib/entries'
import { PHRASES, type Phrase } from '../lib/phrases'
import { usePrefs } from '../lib/prefs'
import { canSpeak, speak } from '../lib/speech'
import { fold } from '../lib/text'
import { toast } from '../lib/toast'

/** Useful, everyday phrases by situation. One tap hears it, one tap adds it to Words (and so to the flashcards). */
export function Phrases() {
  const { studyLang } = usePrefs()
  const [query, setQuery] = useState('')
  const have = useLiveQuery(async () => new Set((await db.entries.orderBy('spanishFolded').uniqueKeys()) as string[]), [])
  const other = studyLang === 'bg' ? 'en' : 'bg'

  const groups = useMemo(() => {
    const q = fold(query.trim())
    if (q.length < 2) return PHRASES
    return PHRASES.map((g) => ({ ...g, phrases: g.phrases.filter((p) => [p.es, p.bg, p.en].some((t) => fold(t).includes(q))) })).filter((g) => g.phrases.length)
  }, [query])

  async function add(p: Phrase) {
    const [id] = await addEntries([{ spanish: p.es, bg: p.bg, en: p.en, type: 'phrase', tags: ['phrases'] }], 'typed')
    toast(`“${p.es}” is in Words now`, { label: 'Undo', run: () => void deleteEntries([id]) })
  }

  return (
    <>
      <PageHeader title="Useful phrases" hand="Frases útiles" subtitle="Everyday Spanish from Spain. Tap + to learn one with your flashcards." />

      <label className="relative block">
        <span className="sr-only">Search the phrases</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: gracias, сметка, bill…"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="h-12 w-full rounded-2xl border border-line bg-surface pl-12 pr-12 text-ink placeholder:text-ink-soft/80 focus:border-primary focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-soft">
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </label>

      {!groups.length && <p className="mt-6 text-center text-ink-soft">No phrase matches “{query}”.</p>}

      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`ph-${g.id}`}>
          <SectionTitle>
            <span id={`ph-${g.id}`}>
              {g.title} <span className="font-hand text-lg normal-case tracking-normal text-primary">· {g.es}</span>
            </span>
          </SectionTitle>
          <Card className="overflow-hidden p-0">
            <ul className="divide-y divide-line">
              {g.phrases.map((p) => {
                const saved = !!have?.has(fold(p.es))
                return (
                  <li key={p.es} className="flex items-center gap-2 py-2.5 pl-5 pr-2">
                    <div className="min-w-0 flex-1">
                      <p lang="es" className="font-semibold leading-snug">
                        {p.es}
                      </p>
                      <p lang={studyLang} className="text-[15px] leading-snug text-ink-soft">
                        {p[studyLang]}
                      </p>
                      <p lang={other} className="text-xs leading-snug text-ink-soft/80">
                        {p[other]}
                      </p>
                    </div>
                    {canSpeak && (
                      <button onClick={() => speak(p.es.replace(/…/g, ''))} aria-label={`Listen: ${p.es}`} className="grid size-11 shrink-0 place-items-center rounded-full text-primary hover:bg-surface-2">
                        <Volume2 className="size-5" aria-hidden="true" />
                      </button>
                    )}
                    {saved ? (
                      <span className="grid size-11 shrink-0 place-items-center text-success" role="img" aria-label="In Words">
                        <Check className="size-5" aria-hidden="true" />
                      </span>
                    ) : (
                      <button onClick={() => void add(p)} aria-label={`Add to Words: ${p.es}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-primary transition active:scale-95">
                        <Plus className="size-5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>
        </section>
      ))}
    </>
  )
}
