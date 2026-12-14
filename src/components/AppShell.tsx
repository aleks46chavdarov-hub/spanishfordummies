import { BookMarked, CalendarCheck, ChartNoAxesColumn, Layers, MessageSquareText, MessagesSquare, MonitorSmartphone, NotebookPen, Plus, Settings, type LucideIcon } from 'lucide-react'
import { Suspense, useLayoutEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { useSheet } from './sheet-context'
import { Toaster } from './Toaster'
import { Wordmark } from './Logo'
import { useCardSync } from '../lib/useReview'

/** The five tabs, like the pages of a school notebook. */
const nav: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Today', icon: CalendarCheck },
  { to: '/notebook', label: 'Words', icon: MessageSquareText },
  { to: '/grammar', label: 'Grammar', icon: BookMarked },
  { to: '/lessons', label: 'Notes', icon: NotebookPen },
  { to: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
]
/** The desktop sidebar also lists these (on the phone they're under More, on Today). */
const more: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/phrases', label: 'Useful phrases', icon: MessagesSquare },
  { to: '/review', label: 'Review options', icon: Layers },
  { to: '/sync', label: 'Phone & computer', icon: MonitorSmartphone },
  { to: '/settings', label: 'Settings', icon: Settings },
]
/** Pages that belong to a tab without living under its address. */
const belongsTo = (path: string, phone: boolean): string | undefined =>
  /^\/grammar\//.test(path)
    ? '/grammar'
    : path === '/phrases'
      ? '/notebook'
      : /^\/files\//.test(path)
        ? '/lessons'
        : phone && /^\/(review|sync|settings|more)$/.test(path)
          ? '/'
          : undefined

export function AppShell() {
  const { openMenu: openAdd } = useSheet()
  const { pathname, hash } = useLocation()
  const navType = useNavigationType()
  useCardSync()

  // A new page opens at the top. Going back keeps where you were, and a #link scrolls to its section.
  useLayoutEffect(() => {
    if (navType !== 'POP' && !hash) window.scrollTo(0, 0)
  }, [pathname, navType, hash])

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line px-4 py-6 md:flex">
        <div className="px-2">
          <Wordmark />
        </div>
        <button
          onClick={openAdd}
          className="mt-8 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-on-primary shadow-card transition hover:brightness-105"
        >
          <Plus className="size-5" aria-hidden="true" /> Add
          <kbd className="ml-1 rounded-md bg-white/20 px-1.5 text-xs font-medium">N</kbd>
        </button>
        <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
          {[...nav, ...more].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition ${
                  isActive || belongsTo(pathname, false) === item.to ? 'bg-accent-soft font-bold text-ink' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'
                }`
              }
            >
              <item.icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto px-3 text-xs text-ink-soft">Your words stay on your devices.</p>
      </aside>

      {/* Page content */}
      <main className="pt-safe mx-auto w-full max-w-2xl px-5 pb-32 md:px-10 md:pb-16">
        <Suspense fallback={<div className="min-h-[60dvh]" />}>
          <Outlet />
        </Suspense>
      </main>

      <Toaster />

      {/* iPhone: Add floats above the tab bar, in the thumb zone */}
      <button
        onClick={openAdd}
        aria-label="Add"
        className="fixed right-4 z-10 grid size-14 place-items-center rounded-full bg-primary text-on-primary shadow-[0_6px_18px_-6px_rgb(22_32_74/0.5)] transition active:scale-95 md:hidden"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }}
      >
        <Plus className="size-7" strokeWidth={2.2} />
      </button>

      {/* iPhone tab bar */}
      <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-line bg-(--tabbar) backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 px-1 pt-1.5">
          {nav.map((item) => (
            <Tab key={item.to} {...item} also={belongsTo(pathname, true) === item.to} />
          ))}
        </div>
      </nav>
    </div>
  )
}

function Tab({ to, label, icon: Icon, also }: { to: string; label: string; icon: LucideIcon; also?: boolean }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `group flex min-h-13 flex-col items-center justify-center gap-0.5 text-[11px] transition ${
          isActive || also ? 'is-on font-bold text-ink' : 'font-medium text-ink-soft'
        }`
      }
    >
      <span className="grid h-7 w-12 place-items-center rounded-full group-[.is-on]:bg-accent-soft">
        <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      {label}
    </NavLink>
  )
}
