import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ClipboardPaste, Layers, Plus, Target, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useSheet } from '../components/sheet-context'
import { buttonClass } from '../components/button-class'
import { LessonActions } from '../components/LessonActions'
import { LessonFiles } from '../components/LessonFiles'
import { LessonPhotos } from '../components/LessonPhotos'
import { Button, Card, SectionTitle } from '../components/ui'
import { WordRow } from '../components/WordRow'
import { db, type Lesson } from '../lib/db'
import { fileTitle } from '../lib/files'
import { deleteLesson, lessonAgo, restoreLesson, updateLesson } from '../lib/lessons'
import { statusByEntry, statusOf } from '../lib/progress'
import { practiceForText } from '../lib/sheetPractice'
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
        <Link to="/lessons" className="mt-4 inline-block font-semibold text-primary">
          Back to lessons
        </Link>
      </div>
    )
  }
  return <LessonEditor key={lesson.id} lesson={lesson} />
}

function LessonEditor({ lesson }: { lesson: Lesson }) {
  const navigate = useNavigate()
  const { openEntry, openWord } = useSheet()
  const { studyLang } = usePrefs()
  const [title, setTitle] = useState(lesson.title)
  const [notes, setNotes] = useState(lesson.notes)
  const words = useLiveQuery(() => db.entries.where('lessonId').equals(lesson.id).reverse().sortBy('createdAt'), [lesson.id])
  const files = useLiveQuery(() => db.files.where('lessonId').equals(lesson.id).toArray(), [lesson.id])
  const cards = useLiveQuery(() => db.cards.toArray(), [])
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

  // Where this lesson's words stand, and what to practise for it.
  const mastery = useMemo(() => {
    if (!words || !cards) return undefined
    const status = statusByEntry(cards)
    const m = { total: 0, new: 0, learning: 0, known: 0 }
    for (const e of words) {
      if (e.archived) continue
      m.total++
      m[statusOf(status, e.id)]++
    }
    return m
  }, [words, cards])
  const practice = useMemo(() => {
    const text = [lesson.title, notes, ...(files ?? []).map((f) => `${fileTitle(f)}\n${(f.text ?? '').slice(0, 1500)}`)].join('\n')
    const links = practiceForText(text, 3)
    const verbs = words?.filter((e) => e.type === 'verb' && !e.archived).length ?? 0
    if (verbs) links.unshift({ label: `This lesson’s verbs (${verbs})`, to: `/practice/verbs?lesson=${lesson.id}` })
    return links
  }, [lesson.title, lesson.id, notes, files, words])
  const canRecap = !!words?.some((e) => !e.archived && e[studyLang]?.trim())

  async function remove() {
    const undo = await deleteLesson(lesson.id)
    navigate('/lessons')
    if (undo) {
      const kept = undo.fileIds.length ? 'Its words and files are kept.' : 'Its words are kept.'
      toast(`Lesson deleted. ${kept}`, { label: 'Undo', run: () => void restoreLesson(undo) })
    }
  }

  return (
    <>
      <Link to="/lessons" className="-ml-2 mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 font-semibold text-primary md:mt-8">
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
        <span className="text-sm text-ink-soft">{lessonAgo(lesson.date)}</span>
      </div>

      <div className="mt-4">
        <LessonActions lessonId={lesson.id} canRecap={canRecap} from={`/lessons/${lesson.id}`} />
      </div>
      {mastery && mastery.total > 0 && (
        <div className="mt-3 px-1">
          <div className="flex h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="bg-success" style={{ width: `${(mastery.known / mastery.total) * 100}%` }} />
            <div className="bg-accent" style={{ width: `${(mastery.learning / mastery.total) * 100}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-ink-soft">
            Your words: {mastery.known} known · {mastery.learning} learning · {mastery.new} new
          </p>
        </div>
      )}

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

      <LessonFiles lessonId={lesson.id} />

      <SectionTitle action={<span className="text-sm text-ink-soft">{words?.length ?? 0}</span>}>Words</SectionTitle>
      {words && words.length > 0 && (
        <Card className="mb-3 overflow-hidden p-0">
          <ul className="divide-y divide-line">
            {words.map((e) => (
              <WordRow key={e.id} e={e} studyLang={studyLang} onOpen={() => openWord(e.id)} />
            ))}
          </ul>
        </Card>
      )}
      {canRecap && (
        <Link to={`/review/session?lesson=${lesson.id}`} state={{ from: `/lessons/${lesson.id}` }} className={buttonClass('secondary', 'mb-2 w-full')}>
          <Layers className="size-5" aria-hidden="true" /> Recap these words
        </Link>
      )}
      <Button className="w-full" onClick={() => openEntry({ lessonId: lesson.id })}>
        <Plus className="size-5" aria-hidden="true" /> Add a word to this lesson
      </Button>
      <Link to={`/add/list?lesson=${lesson.id}`} className={buttonClass('secondary', 'mt-2 w-full')}>
        <ClipboardPaste className="size-5" aria-hidden="true" /> Paste a list or photo text
      </Link>

      {practice.length > 0 && (
        <>
          <SectionTitle>Practise this lesson</SectionTitle>
          <Card className="py-4">
            <ul className="flex flex-wrap gap-2">
              {practice.map((p) => (
                <li key={p.to}>
                  <Link to={p.to} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
                    <Target className="size-4 text-primary" aria-hidden="true" />
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <button
        onClick={() => void remove()}
        className="mx-auto mt-10 flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-danger hover:bg-surface-2"
      >
        <Trash2 className="size-4" aria-hidden="true" /> Delete lesson
      </button>
    </>
  )
}
