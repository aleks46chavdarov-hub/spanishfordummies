import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, PageHeader, SectionTitle } from '../components/ui'
import { capFirst, isSameDay, monthGrid } from '../lib/dates'
import { db } from '../lib/db'
import { todayIso } from '../lib/lessons'
import { isKnown } from '../lib/review'

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] // Spanish initials, Monday first

export function Progress() {
  const [today] = useState(() => new Date())
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const days = monthGrid(cursor.y, cursor.m)
  const monthLabel = capFirst(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(cursor.y, cursor.m, 1)),
  )
  const wordCount = useLiveQuery(() => db.entries.count(), [])
  const lessons = useLiveQuery(() => db.lessons.toArray(), [])
  const known = useLiveQuery(async () => {
    const ids = new Set<string>()
    await db.cards.each((c) => isKnown(c) && ids.add(c.entryId))
    return ids.size
  }, [])
  const reviewedAt = useLiveQuery(async () => {
    const times: number[] = []
    await db.reviewLogs.each((l) => times.push(l.reviewedAt))
    return times
  }, [])
  const createdAt = useLiveQuery(async () => {
    const times: number[] = []
    await db.entries.each((e) => times.push(e.createdAt))
    return times
  }, [])

  // Per day: lessons logged, words added and cards reviewed (keyed by yyyy-mm-dd).
  const activity = useMemo(() => {
    const m = new Map<string, { lesson: boolean; words: number; reviews: number }>()
    const at = (k: string) => m.get(k) ?? m.set(k, { lesson: false, words: 0, reviews: 0 }).get(k)!
    lessons?.forEach((l) => (at(l.date).lesson = true))
    createdAt?.forEach((t) => at(todayIso(new Date(t))).words++)
    reviewedAt?.forEach((t) => at(todayIso(new Date(t))).reviews++)
    return m
  }, [lessons, createdAt, reviewedAt])

  const shift = (n: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  return (
    <>
      <PageHeader title="Progress" subtitle="Tu progreso" />

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat value={String(wordCount ?? '–')} label="Words" />
        <Stat value={String(known ?? '–')} label="Known" />
        <Stat value={String(lessons?.length ?? '–')} label="Lessons" />
      </div>

      <SectionTitle>Calendar</SectionTitle>
      <Card className="px-3 sm:px-5">
        <div className="mb-3 flex items-center justify-between px-1">
          <button onClick={() => shift(-1)} aria-label="Previous month" className="grid size-11 place-items-center rounded-full hover:bg-surface-2">
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="font-serif text-lg font-semibold" aria-live="polite">
            {monthLabel}
          </h2>
          <button onClick={() => shift(1)} aria-label="Next month" className="grid size-11 place-items-center rounded-full hover:bg-surface-2">
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdays.map((w) => (
            <div key={w} className="pb-2 text-xs font-semibold text-ink-soft" aria-hidden="true">
              {w}
            </div>
          ))}
          {days.map((d) => {
            const inMonth = d.getMonth() === cursor.m
            const isToday = isSameDay(d, today)
            const day = inMonth ? activity.get(todayIso(d)) : undefined
            const label = day
              ? [day.lesson && 'lesson', day.words && `${day.words} words added`, day.reviews && `${day.reviews} cards reviewed`].filter(Boolean).join(', ')
              : undefined
            return (
              <div
                key={d.toISOString()}
                aria-current={isToday ? 'date' : undefined}
                aria-hidden={!inMonth || undefined}
                title={label || undefined}
                className={`flex aspect-square flex-col md:aspect-auto md:h-12 items-center justify-center rounded-xl text-[15px] ${
                  isToday ? 'bg-primary font-semibold text-on-primary' : 'text-ink'
                }`}
              >
                {inMonth ? d.getDate() : ''}
                {day && (
                  <span className="mt-0.5 flex h-1.5 gap-0.5" aria-hidden="true">
                    {day.lesson && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-primary'}`} />}
                    {day.words > 0 && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-accent'}`} />}
                    {day.reviews > 0 && <span className={`size-1.5 rounded-full ${isToday ? 'bg-on-primary' : 'bg-success'}`} />}
                  </span>
                )}
                {label && <span className="sr-only">: {label}</span>}
              </div>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-1 pt-4 text-xs text-ink-soft">
          <Legend className="bg-primary" label="Lesson" />
          <Legend className="bg-accent" label="Words added" />
          <Legend className="bg-success" label="Reviewed" />
        </div>
      </Card>

      <SectionTitle>Level</SectionTitle>
      <Card>
        <div className="flex items-center justify-between">
          <span className="font-serif text-lg font-semibold">A1 · second half</span>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold">estimate</span>
        </div>
        <div className="mt-4 grid grid-cols-6 gap-1.5" aria-hidden="true">
          {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
            <div key={l} className="text-center">
              <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                {l === 'A1' && <div className="h-full w-3/4 rounded-full bg-primary" />}
              </div>
              <div className="mt-1.5 text-xs font-semibold text-ink-soft">{l}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          From your notes (Modules 1–2), you're in the second half of A1. A word counts as “known” once FSRS expects you to
          remember it for 3+ weeks; the level bar will follow those words as they grow.
        </p>
      </Card>
    </>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card className="px-4 py-4 text-center">
      <div className="font-serif text-3xl font-semibold">{value}</div>
      <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</div>
    </Card>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2.5 rounded-full ${className}`} aria-hidden="true" />
      {label}
    </span>
  )
}
