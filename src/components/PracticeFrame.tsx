import { X } from 'lucide-react'
import type { ReactNode } from 'react'

/** Full-screen frame for practice drills: close button, progress bar, counter. */
export function PracticeFrame({
  children,
  progress,
  count,
  onClose,
}: {
  children: ReactNode
  progress?: number
  count?: string
  onClose: () => void
}) {
  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5">
      <div className="flex min-h-14 items-center gap-3">
        <button onClick={onClose} aria-label="Close" className="-ml-2 grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
          <X className="size-6" />
        </button>
        {progress !== undefined && (
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {count && <span className="text-sm font-semibold tabular-nums text-ink-soft">{count}</span>}
      </div>
      {children}
    </main>
  )
}

