import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Friendly empty state. The icon disc is a placeholder until the illustrations arrive. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="animate-fade flex flex-col items-center px-6 py-10 text-center">
      <div className="relative mb-5">
        <div className="absolute -right-2 -top-1 size-6 rounded-full bg-accent-soft" aria-hidden="true" />
        <div className="grid size-24 place-items-center rounded-full bg-primary-soft">
          <Icon className="size-10 text-primary" strokeWidth={1.6} aria-hidden="true" />
        </div>
      </div>
      <h3 className="font-serif text-xl font-semibold">{title}</h3>
      <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-ink-soft">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
