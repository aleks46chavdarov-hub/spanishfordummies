import { dismissToast, useToast } from '../lib/toast'

/** Toasts sit above the tab bar, or near the top on full-screen pages (where the main buttons are at the bottom). */
export function Toaster({ top = false }: { top?: boolean }) {
  const t = useToast()
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 ${
        top ? 'top-[calc(env(safe-area-inset-top)+3.75rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] md:bottom-6'
      }`}
    >
      {t && (
        <div
          key={t.id}
          className="animate-fade pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink py-2 pl-4 pr-2 text-[15px] text-paper shadow-card"
        >
          <span className="py-1.5">{t.message}</span>
          {t.action && (
            <button
              onClick={() => {
                t.action?.run()
                dismissToast()
              }}
              className="min-h-10 rounded-xl px-3 font-semibold text-accent hover:bg-white/10"
            >
              {t.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
