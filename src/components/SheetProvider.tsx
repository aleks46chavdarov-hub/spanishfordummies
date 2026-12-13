import { Camera, ClipboardPaste, NotebookPen, Type, X, type LucideIcon } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { db, type Entry } from '../lib/db'
import { createLesson } from '../lib/lessons'
import { Art } from './Art'
import { EntryForm } from './EntryForm'
import { SheetContext, type SheetApi } from './sheet-context'

// The word page loads on first use (it's not needed to start the app).
const WordDetails = lazy(() => import('./WordDetails').then((m) => ({ default: m.WordDetails })))

type State =
  | null
  | { kind: 'menu' }
  | { kind: 'word'; entryId: string; key: number }
  /** `back`: the word page to return to after editing. */
  | { kind: 'entry'; entry?: Entry; lessonId?: string; focus?: string; back?: string; key: number }

export function SheetProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<State>(null)
  const navigate = useNavigate()

  const api = useMemo<SheetApi>(
    () => ({
      openMenu: () => setState({ kind: 'menu' }),
      openEntry: async (opts) => {
        const entry = opts?.entryId ? await db.entries.get(opts.entryId) : undefined
        setState({ kind: 'entry', entry, lessonId: opts?.lessonId ?? entry?.lessonId, key: Date.now() })
      },
      openWord: (entryId) => setState({ kind: 'word', entryId, key: Date.now() }),
      close: () => setState(null),
    }),
    [],
  )

  const editWord = useCallback(async (entryId: string, focus?: string) => {
    const entry = await db.entries.get(entryId)
    if (entry) setState({ kind: 'entry', entry, lessonId: entry.lessonId, focus, back: entryId, key: Date.now() })
  }, [])

  /** Leaves the edit form: back to the word page it came from, or closed. */
  const leaveForm = useCallback(() => {
    setState((s) => (s?.kind === 'entry' && s.back ? { kind: 'word', entryId: s.back, key: Date.now() } : null))
  }, [])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (state && !d.open) d.showModal()
    if (!state && d.open) d.close()
    // showModal() focuses the first button; move focus to the field marked for it instead.
    if (state) d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [state])

  // Desktop shortcuts (when not typing in a field): N adds a word, / searches the notebook.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        void api.openEntry()
      } else if (e.key === '/') {
        e.preventDefault()
        navigate('/notebook')
        focusSearch()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [api, navigate])

  const logLesson = useCallback(async () => {
    const id = await createLesson()
    setState(null)
    navigate(`/lessons/${id}`)
  }, [navigate])

  return (
    <SheetContext.Provider value={api}>
      {children}
      <dialog
        ref={ref}
        aria-label={state?.kind === 'entry' ? (state.entry ? 'Edit word' : 'New word') : state?.kind === 'word' ? 'Word' : 'Add'}
        onClose={() => setState(null)}
        onClick={(e) => e.target === ref.current && setState(null)}
        className="m-0 mt-auto max-h-none w-full max-w-none bg-transparent p-0 text-ink md:m-auto md:max-w-lg"
      >
        {state?.kind === 'menu' && (
          <div className="animate-sheet pb-safe rounded-t-[28px] bg-surface shadow-card md:rounded-[28px] md:pb-0">
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line md:hidden" aria-hidden="true" />
            <div className="flex items-center gap-3 px-6 pb-2 pt-4">
              <Art name="onboardingCapture" className="-my-2 w-16 shrink-0" />
              <h2 className="flex-1 font-serif text-2xl font-semibold">Add</h2>
              <button
                onClick={() => setState(null)}
                className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <ul className="space-y-1 px-4 pb-6">
              <MenuOption icon={Type} title="Type a word" text="Spanish, Bulgarian or English" onClick={() => api.openEntry()} />
              <MenuOption icon={NotebookPen} title="Log a lesson" text="Notes and words from today's class" onClick={logLesson} />
              <MenuOption
                icon={ClipboardPaste}
                title="Paste a list"
                text="Many words at once, from your notes"
                onClick={() => {
                  setState(null)
                  navigate('/add/list')
                }}
              />
              <MenuOption
                icon={Camera}
                title="From a photo"
                text="Scan a printed page, or ChatGPT for handwriting"
                onClick={() => {
                  setState(null)
                  navigate('/add/list?photo')
                }}
              />
            </ul>
          </div>
        )}
        {state?.kind === 'entry' && (
          <EntryForm
            key={state.key}
            initial={state.entry}
            lessonId={state.lessonId}
            focusField={state.focus}
            onClose={leaveForm}
            onDeleted={() => setState(null)}
            onOpenWord={api.openWord}
          />
        )}
        {state?.kind === 'word' && (
          <Suspense fallback={<div className="h-[60dvh] rounded-t-[28px] bg-paper md:rounded-[28px]" aria-busy="true" />}>
            <WordDetails
            key={state.key}
            entryId={state.entryId}
            onClose={() => setState(null)}
            onEdit={(focus) => void editWord(state.entryId, focus)}
            onGo={(to) => {
              setState(null)
              navigate(to)
            }}
          />
          </Suspense>
        )}
      </dialog>
    </SheetContext.Provider>
  )
}

function MenuOption({
  icon: Icon,
  title,
  text,
  soon,
  onClick,
}: {
  icon: LucideIcon
  title: string
  text: string
  soon?: boolean
  onClick?: () => void
}) {
  return (
    <li>
      <button
        disabled={soon}
        onClick={onClick}
        className="flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:bg-surface-2 disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span
          className={`grid size-12 shrink-0 place-items-center rounded-2xl ${soon ? 'bg-surface-2 text-ink-soft' : 'bg-primary-soft text-primary'}`}
        >
          <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${soon ? 'text-ink-soft' : ''}`}>{title}</span>
          <span className="block text-sm text-ink-soft">{text}</span>
        </span>
        {soon && <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">Soon</span>}
      </button>
    </li>
  )
}

/** Focuses the notebook search box once the Notebook has shown it (it appears when the words have loaded). */
function focusSearch(tries = 20) {
  const box = document.getElementById('notebook-search')
  if (box) box.focus()
  else if (tries > 0) setTimeout(() => focusSearch(tries - 1), 50)
}
