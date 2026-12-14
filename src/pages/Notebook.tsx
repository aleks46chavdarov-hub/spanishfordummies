import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, MessagesSquare, Search, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Art } from '../components/Art'
import { CaptureCard } from '../components/CaptureCard'
import { EmptyState } from '../components/EmptyState'
import { useSheet } from '../components/sheet-context'
import { Button, Card, PageHeader, Segmented } from '../components/ui'
import { WordRow } from '../components/WordRow'
import { db, type Entry } from '../lib/db'
import { matchesQuery, sortKey } from '../lib/entries'
import { statusByEntry, statusOf, type Status } from '../lib/progress'
import { usePrefs } from '../lib/prefs'
import { fixLookalikes, fold, hasCyrillic } from '../lib/text'

export function Notebook() {
  const [params] = useSearchParams()
  // Lessons and grammar moved to their own page (old links still work).
  const tab = params.get('tab')
  if (tab === 'lessons') return <Navigate to="/lessons" replace />
  if (tab === 'grammar') return <Navigate to="/grammar" replace />
  return <NotebookPage />
}

function NotebookPage() {
  const count = useLiveQuery(() => db.entries.count(), [])
  return (
    <>
      <PageHeader title="Words" hand="Tus palabras" action={!!count && <Art name="emptyNotebook" className="-mb-2 w-20 shrink-0 md:w-24" />} />
      <CaptureCard target="words" />
      <Link
        to="/phrases"
        className="mt-3 flex min-h-16 items-center gap-4 rounded-3xl border border-line bg-surface px-4 py-3 shadow-card transition hover:bg-surface-2"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-ink">
          <MessagesSquare className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Useful phrases</span>
          <span className="block text-sm text-ink-soft">Everyday Spanish by situation, ready to add</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
      </Link>
      <div className="mt-2" />
      <Words />
    </>
  )
}

type TypeFilter = 'all' | 'noun' | 'verb' | 'adjective' | 'phrase' | 'other'
const typeFilters: { value: TypeFilter; label: string; match: (e: Entry) => boolean }[] = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'noun', label: 'Nouns', match: (e) => e.type === 'noun' },
  { value: 'verb', label: 'Verbs', match: (e) => e.type === 'verb' },
  { value: 'adjective', label: 'Adjectives', match: (e) => e.type === 'adjective' },
  { value: 'phrase', label: 'Phrases', match: (e) => e.type === 'phrase' || e.type === 'expression' },
  { value: 'other', label: 'Other', match: (e) => e.type === 'adverb' || e.type === 'other' },
]

type StatusFilter = 'all' | Status
const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'learning', label: 'Learning' },
  { value: 'known', label: 'Known' },
]

function Words() {
  const { openEntry, openWord } = useSheet()
  const { studyLang } = usePrefs()
  const [params, setParams] = useSearchParams()
  const status = (statusFilters.find((f) => f.value === params.get('status'))?.value ?? 'all') as StatusFilter
  const setStatus = (v: StatusFilter) => setParams(v === 'all' ? {} : { status: v }, { replace: true })
  const entries = useLiveQuery(() => db.entries.toArray(), [])
  const statuses = useLiveQuery(async () => statusByEntry(await db.cards.toArray()), [])
  const [query, setQuery] = useState('')
  const [type, setType] = useState<TypeFilter>('all')
  // ?tag= comes from a topic tapped on a word's page.
  const [tag, setTag] = useState<string | null>(() => params.get('tag'))
  const [sort, setSort] = useState<'recent' | 'az'>('recent')

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    entries?.forEach((e) => e.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t)
  }, [entries])

  const list = useMemo(() => {
    if (!entries) return []
    const q = fold(query)
    // "саsа" typed on the Bulgarian keyboard also finds "casa" (Bulgarian words still match as typed).
    const latin = hasCyrillic(q) ? fixLookalikes(q) : null
    const match = typeFilters.find((f) => f.value === type)!.match
    const out = entries.filter(
      (e) =>
        match(e) &&
        (!tag || e.tags.includes(tag)) &&
        (status === 'all' || (statuses && statusOf(statuses, e.id) === status)) &&
        (matchesQuery(e, q) || (!!latin && matchesQuery(e, latin))),
    )
    const az = (a: Entry, b: Entry) => sortKey(a).localeCompare(sortKey(b), 'es')
    return out.sort(sort === 'az' ? az : (a, b) => b.createdAt - a.createdAt || az(a, b))
  }, [entries, query, type, tag, sort, status, statuses])

  if (entries === undefined) return <ListSkeleton />

  if (entries.length === 0) {
    return (
      <EmptyState
        art="emptyNotebook"
        title="Your notebook is empty"
        text="Every word you add lives here. Search works with or without accents, in Spanish, Bulgarian or English."
        action={
          <div className="flex flex-col items-center gap-3">
            <Button onClick={() => openEntry()}>Add a word</Button>
            <Link to="/settings#data" className="text-sm font-semibold text-primary">
              or import your starter pack
            </Link>
          </div>
        }
      />
    )
  }

  return (
    <>
      <label className="relative mt-4 block">
        <span className="sr-only">Search your words</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          id="notebook-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: casa, къща, house…"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="h-12 w-full rounded-2xl border border-line bg-surface pl-12 pr-4 text-ink shadow-card placeholder:text-ink-soft/80 focus:border-primary focus:outline-none"
        />
      </label>

      {statuses && statuses.size > 0 && (
        <div className="mt-3">
          <Segmented<StatusFilter> label="Filter by progress" value={status} onChange={setStatus} options={statusFilters} />
        </div>
      )}

      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by type">
        {typeFilters.map((f) => (
          <FilterChip key={f.value} pressed={type === f.value} onClick={() => setType(f.value)}>
            {f.label}
          </FilterChip>
        ))}
      </div>
      {tags.length > 0 && (
        <div className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by topic">
          {tags.map((t) => (
            <FilterChip key={t} pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} subtle>
              #{t}
            </FilterChip>
          ))}
        </div>
      )}

      <div className="mb-2 mt-4 flex items-center justify-between px-1 text-sm">
        <span className="font-medium text-ink-soft">
          {list.length} {list.length === 1 ? 'word' : 'words'}
        </span>
        <button
          onClick={() => setSort(sort === 'recent' ? 'az' : 'recent')}
          className="min-h-9 rounded-lg px-2 font-semibold text-primary hover:bg-primary-soft"
        >
          {sort === 'recent' ? 'Newest first' : 'A → Z'}
        </button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing found"
          text={
            query
              ? `No words match “${query}”. Want to add it?`
              : status === 'known'
                ? 'No known words yet. A word counts as known once you remember it for 3+ weeks.'
                : 'No words match these filters.'
          }
          action={
            query ? (
              <Button onClick={() => openEntry()}>Add a word</Button>
            ) : (
              <Button variant="secondary" onClick={() => (setType('all'), setTag(null), setStatus('all'))}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-line">
            {list.map((e) => (
              <WordRow key={e.id} e={e} studyLang={studyLang} onOpen={() => openWord(e.id)} />
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}

function FilterChip({
  pressed,
  onClick,
  children,
  subtle,
}: {
  pressed: boolean
  onClick: () => void
  children: React.ReactNode
  subtle?: boolean
}) {
  return (
    <button
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${
        pressed ? 'border-ink bg-ink text-paper' : subtle ? 'border-transparent bg-surface-2 text-ink-soft' : 'border-line bg-surface text-ink-soft'
      }`}
    >
      {children}
    </button>
  )
}

export function ListSkeleton() {
  return (
    <div className="mt-4 space-y-3" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-3xl bg-surface-2" />
      ))}
    </div>
  )
}
