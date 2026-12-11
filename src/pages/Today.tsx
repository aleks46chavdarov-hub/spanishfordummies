import { BookOpen, Layers, NotebookPen, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { useAddSheet } from '../components/AddSheet'
import { Button, Card, PageHeader, SectionTitle } from '../components/ui'
import { greeting, spanishLongDate } from '../lib/dates'

export function Today() {
  const openAdd = useAddSheet()

  return (
    <>
      <PageHeader
        subtitle={spanishLongDate()}
        title={`${greeting()} 👋`}
        action={
          <Link
            to="/settings"
            aria-label="Settings"
            className="mt-1 grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2 md:hidden"
          >
            <Settings className="size-6" strokeWidth={1.8} />
          </Link>
        }
      />

      <Card className="mt-4 overflow-hidden">
        <div className="flex items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft">
            <Layers className="size-6 text-ink" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h2 className="font-serif text-xl font-semibold">Nothing to review yet</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
              Add your first words, and short daily reviews will appear here.
            </p>
          </div>
        </div>
        <Button className="mt-5 w-full" onClick={openAdd}>
          Add your first word
        </Button>
      </Card>

      <SectionTitle>Recently added</SectionTitle>
      <Card className="flex items-center gap-4 py-4">
        <BookOpen className="size-6 shrink-0 text-ink-soft" strokeWidth={1.6} aria-hidden="true" />
        <p className="text-[15px] text-ink-soft">New words will show up here.</p>
      </Card>

      <SectionTitle>Last lesson</SectionTitle>
      <Card className="flex items-center gap-4 py-4">
        <NotebookPen className="size-6 shrink-0 text-ink-soft" strokeWidth={1.6} aria-hidden="true" />
        <p className="flex-1 text-[15px] text-ink-soft">Log a lesson to keep your notes and words together.</p>
      </Card>
    </>
  )
}
