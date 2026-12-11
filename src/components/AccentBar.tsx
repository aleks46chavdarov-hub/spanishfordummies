import type { RefObject } from 'react'

const chars = ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ', '¿', '¡']

/** One-tap Spanish characters for a text field (the Bulgarian keyboard doesn't have them). */
export function AccentBar({
  target,
  value,
  onChange,
}: {
  target: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
  value: string
  onChange: (v: string) => void
}) {
  const insert = (ch: string) => {
    const el = target.current
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    onChange(value.slice(0, start) + ch + value.slice(end))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + ch.length, start + ch.length)
    })
  }
  return (
    <div className="mt-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]" aria-label="Spanish characters">
      {chars.map((ch) => (
        <button
          key={ch}
          type="button"
          onPointerDown={(e) => e.preventDefault()} // keep the keyboard open
          onClick={() => insert(ch)}
          className="grid h-10 min-w-10 shrink-0 place-items-center rounded-lg border border-line bg-surface-2 text-lg font-medium text-ink active:bg-primary-soft"
          aria-label={`Insert ${ch}`}
        >
          {ch}
        </button>
      ))}
    </div>
  )
}
