import type { ComponentProps, ReactNode } from 'react'
import { buttonClass, type ButtonVariant } from './button-class'


export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant }) {
  return (
    <button
      className={buttonClass(variant, className)}
      {...props}
    />
  )
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  // A padding of its own (p-0 for lists that run edge to edge) replaces the default: in the CSS, p-5 would win over p-0.
  const pad = /(^|\s)p-\S+/.test(className) ? '' : 'p-5 '
  return <section className={`rounded-3xl border border-line bg-surface ${pad}shadow-card ${className}`}>{children}</section>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-baseline justify-between px-1">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-soft">{children}</h2>
      {action}
    </div>
  )
}

/**
 * A page's title. `action` sits beside the title (a button); `tools` are small icon buttons on the line above it,
 * like an iPhone navigation bar, so a long title keeps the full width.
 */
export function PageHeader({ title, subtitle, action, tools }: { title: string; subtitle?: string; action?: ReactNode; tools?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 pb-2 pt-4 md:pt-10">
      <div className="min-w-0 flex-1">
        {(subtitle || tools) && (
          <div className="mb-1 flex min-h-5 items-center justify-between gap-2">
            {subtitle && <p className="text-sm font-medium text-ink-soft">{subtitle}</p>}
            {tools && <div className="-my-3 -mr-2 ml-auto flex shrink-0">{tools}</div>}
          </div>
        )}
        <h1 className="font-serif text-[34px] font-semibold leading-tight tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  )
}

/** A wide table that scrolls sideways: focusable, so it can also be scrolled with the keyboard. */
export function ScrollX({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={`overflow-x-auto rounded-[inherit] focus-visible:outline-2 focus-visible:outline-primary ${className}`}>
      {children}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-2xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-xl px-4 text-sm font-semibold transition ${
            value === o.value ? 'bg-surface text-ink shadow-card' : 'text-ink-soft'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
