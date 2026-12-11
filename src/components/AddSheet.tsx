import { Camera, ClipboardPaste, Type, X, type LucideIcon } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

const AddSheetContext = createContext<() => void>(() => {})

/** Opens the "Add" sheet from anywhere: `const openAdd = useAddSheet()`. */
export function useAddSheet() {
  return useContext(AddSheetContext)
}

export function AddSheetProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const show = useCallback(() => setOpen(true), [])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  // Desktop shortcut: N opens the sheet (when not typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <AddSheetContext.Provider value={show}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="add-title"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && setOpen(false)}
        className="m-0 mt-auto w-full max-w-none bg-transparent p-0 text-ink md:m-auto md:max-w-md"
      >
        <div className="animate-sheet pb-safe rounded-t-[28px] bg-surface shadow-card md:rounded-[28px] md:pb-0">
          <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line md:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between px-6 pb-2 pt-4">
            <h2 id="add-title" className="font-serif text-2xl font-semibold">
              Add words
            </h2>
            <button
              onClick={() => setOpen(false)}
              className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
          </div>
          <ul className="space-y-2 px-4 pb-6">
            <Option icon={Type} title="Type a word" text="Spanish, English or Bulgarian" soon="Next update" />
            <Option icon={ClipboardPaste} title="Paste a list" text="From your notes or iPhone Live Text" soon="Coming soon" />
            <Option icon={Camera} title="From a photo" text="Scan a notebook or textbook page" soon="Coming soon" />
          </ul>
        </div>
      </dialog>
    </AddSheetContext.Provider>
  )
}

function Option({ icon: Icon, title, text, soon }: { icon: LucideIcon; title: string; text: string; soon?: string }) {
  return (
    <li>
      <button
        disabled={!!soon}
        className="flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:bg-surface-2 disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-ink-soft">{text}</span>
        </span>
        {soon && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink">{soon}</span>
        )}
      </button>
    </li>
  )
}
