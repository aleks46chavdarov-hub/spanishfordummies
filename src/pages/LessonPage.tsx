import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ClipboardPaste, GraduationCap, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useSheet } from '../components/sheet-context'
import { buttonClass } from '../components/button-class'
import { LessonPhotos } from '../components/LessonPhotos'
import { Button, Card, SectionTitle } from '../components/ui'
import { WordRow } from '../components/WordRow'
import { db, type Lesson } from '../lib/db'
import { deleteLesson, restoreLesson, updateLesson } from '../lib/lessons'
import { usePrefs } from '../lib/prefs'
import { toast } from '../lib/toast'
import { ListSkeleton } from './Notebook'

export function LessonPage() {
  const { id = '' } = useParams()
  const lesson = useLiveQuery(() => db.lessons.get(id).then((l) => l ?? null), [id])
  if (lesson === undefined) return <ListSkeleton />
  if (lesson === null) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-xl font-semibold">This lesson doesn't exist anymore.</p>
        <Link to="/notebook?tab=lessons" className="mt-4 inline-block font-semibold text-primary">
          Back to lessons
        </Link>
      </div>
    )
  }
  return <LessonEditor key={lesson.id} lesson={lesson} />
}

function LessonEditor({ lesson }: { lesson: Lesson }) {
  const navigate = useNavigate()
  const { openEntry } = useSheet()
  const { studyLang } = usePrefs()
  const [title, setTitle] = useState(lesson.title)
  const [notes, setNotes] = useState(lesson.notes)
  const words = useLiveQuery(() => db.entries.where('lessonId').equals(lesson.id).reverse().sortBy('createdAt'), [lesson.id])
  const notesRef = useRef<HTMLTextAreaElement>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)

  // Autosave title + notes shortly after typing stops.
  useEffect(() => {
    if (title === lesson.title && notes === lesson.notes) return
    const t = setTimeout(() => void updateLesson(lesson.id, { title: title.trim() || 'Untitled lesson', notes }), 500)
    return () => clearTimeout(t)
  }, [title, notes, lesson])

  // Grow the notes box with its content.
  useEffect(() => {
    const el = notesRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 160)}px`
  }, [notes])

  // A long title wraps onto more lines instead of being cut off.
  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [title])

  async function remove() {
    const undo = await deleteLesson(lesson.id)
    navigate('/notebook?tab=lessons')
    if (undo) toast('Lesson deleted (its words are kept)', { label: 'Undo', run: () => void restoreLesson(undo) })
  }

  return (
    <>
      <Link
        to="/notebook?tab=lessons"
        className="-ml-2 mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 font-semibold text-primary md:mt-8"
      >
        <ChevronLeft className="size-5" aria-hidden="true" /> Lessons
      </Link>

      <label htmlFor="l-title" className="sr-only">
        Lesson title
      </label>
      <textarea
        id="l-title"
        ref={titleRef}
        rows={1}
        value={title}
        enterKeyHint="done"
        onChange={(e) => setTitle(e.target.value.replace(/\s*\n\s*/g, ' '))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
        className="mt-1 block w-full resize-none overflow-hidden rounded-xl bg-transparent px-1 py-1 font-serif text-[30px] font-semibold leading-tight focus:bg-surface focus:outline-none"
      />
      <div className="mt-1 flex items-center gap-2 px-1">
        <label htmlFor="l-date" className="text-sm font-medium text-ink-soft">
          Date
        </label>
        <input
          id="l-date"
          type="date"
          value={lesson.date}
          onChange={(e) => e.target.value && void updateLesson(lesson.id, { date: e.target.value })}
          className="min-h-10 rounded-lg bg-surface-2 px-2 text-[16px] text-ink"
        />
      </div>

      <SectionTitle>Notes</SectionTitle>
      <Card className="p-0">
        <label htmlFor="l-notes" className="sr-only">
          Lesson notes
        </label>
        <textarea
          id="l-notes"
          ref={notesRef}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Grammar rules, teacher's tips, homework… Saved automatically."
          className="block w-full resize-none rounded-3xl bg-transparent p-5 leading-relaxed text-ink placeholder:text-ink-soft/70 focus:outline-none"
        />
      </Card>

      <LessonPhotos lessonId={lesson.id} />

      <SectionTitle action={<span className="text-sm text-ink-soft">{words?.length ?? 0}</span>}>Words</SectionTitle>
      {words && words.length > 0 && (
        <Card className="mb-3 overflow-hidden p-0">
          <ul className="divide-y divide-line">
            {words.map((e) => (
              <WordRow key={e.id} e={e} studyLang={studyLang} onOpen={() => openEntry({ entryId: e.id })} />
            ))}
          </ul>
        </Card>
      )}
      {words && words.some((e) => !e.archived && e[studyLang]?.trim()) && (
        <Link to={`/review/session?lesson=${lesson.id}`} state={{ from: `/lessons/${lesson.id}` }} className={buttonClass('secondary', 'mb-2 w-full')}>
          <GraduationCap className="size-5" aria-hidden="true" /> Recap these words
        </Link>
      )}
      <Button className="w-full" onClick={() => openEntry({ lessonId: lesson.id })}>
        <Plus className="size-5" aria-hidden="true" /> Add a word to this lesson
      </Button>
      <Link to={`/add/list?lesson=${lesson.id}`} className={buttonClass('secondary', 'mt-2 w-full')}>
        <ClipboardPaste className="size-5" aria-hidden="true" /> Paste a list or photo text
      </Link>

      <button
        onClick={() => void remove()}
        className="mx-auto mt-10 flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-danger hover:bg-surface-2"
      >
        <Trash2 className="size-4" aria-hidden="true" /> Delete lesson
      </button>
    </>
  )
}
