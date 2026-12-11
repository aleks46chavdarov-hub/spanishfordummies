import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Card, PageHeader, SectionTitle } from '../components/ui'
import { capFirst, isSameDay, monthGrid } from '../lib/dates'

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] // Spanish initials, Monday first

export function Progress() {
  const [today] = useState(() => new Date())
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const days = monthGrid(cursor.y, cursor.m)
  const monthLabel = capFirst(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(cursor.y, cursor.m, 1)),
  )
  const shift = (n: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  return (
    <>
      <PageHeader title="Progress" subtitle="Tu progreso" />

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat value="0" label="Words" />
        <Stat value="0" label="Known" />
        <Stat value="0" label="Lessons" />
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
            return (
              <div
                key={d.toISOString()}
                aria-current={isToday ? 'date' : undefined}
                aria-hidden={!inMonth || undefined}
                className={`flex aspect-square flex-col md:aspect-auto md:h-12 items-center justify-center rounded-xl text-[15px] ${
                  isToday ? 'bg-primary font-semibold text-on-primary' : 'text-ink'
                }`}
              >
                {inMonth ? d.getDate() : ''}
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
          <span className="font-serif text-lg font-semibold">To be calibrated</span>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold">A1 → C2</span>
        </div>
        <div className="mt-4 grid grid-cols-6 gap-1.5" aria-hidden="true">
          {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
            <div key={l} className="text-center">
              <div className="h-2 rounded-full bg-surface-2" />
              <div className="mt-1.5 text-xs font-semibold text-ink-soft">{l}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Once your notes are in, we'll estimate your level from the words you know and the topics you've covered.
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
