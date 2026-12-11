import { BookOpen, Search } from 'lucide-react'
import { useState } from 'react'
import { useAddSheet } from '../components/AddSheet'
import { EmptyState } from '../components/EmptyState'
import { Button, PageHeader } from '../components/ui'

const filters = ['All', 'Nouns', 'Verbs', 'Adjectives', 'Phrases', 'Lessons'] as const

export function Notebook() {
  const openAdd = useAddSheet()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof filters)[number]>('All')

  return (
    <>
      <PageHeader title="Notebook" subtitle="Tu libreta" />

      <label className="relative mt-3 block">
        <span className="sr-only">Search your words</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search in Spanish, English or Bulgarian"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="h-12 w-full rounded-2xl border border-line bg-surface pl-12 pr-4 text-ink shadow-card placeholder:text-ink-soft/80 focus:border-primary focus:outline-none"
        />
      </label>

      <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter">
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`min-h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${
              filter === f ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-soft'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <EmptyState
        icon={BookOpen}
        title="Your notebook is empty"
        text="Every word you add lives here, sorted by lesson and type. Search works with or without accents."
        action={<Button onClick={openAdd}>Add words</Button>}
      />
    </>
  )
}
