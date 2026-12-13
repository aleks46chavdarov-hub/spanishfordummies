import { BookOpen, CalendarDays, GraduationCap, House, Layers, MonitorSmartphone, Plus, Settings, type LucideIcon } from 'lucide-react'
import { Suspense, useLayoutEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { useSheet } from './sheet-context'
import { Toaster } from './Toaster'
import { Wordmark } from './Logo'
import { useCardSync } from '../lib/useReview'

const nav: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Today', icon: House },
  { to: '/notebook', label: 'Notebook', icon: BookOpen },
  { to: '/review', label: 'Review', icon: Layers },
  { to: '/lessons', label: 'Lessons', icon: GraduationCap },
]
/** The desktop sidebar also lists these (on the phone they're reached from Today and Lessons). */
const more: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/progress', label: 'Progress', icon: CalendarDays },
  { to: '/sync', label: 'Phone & computer', icon: MonitorSmartphone },
  { to: '/settings', label: 'Settings', icon: Settings },
]
/** Pages that belong to a tab without living under its address. */
const belongsTo = (path: string, phone: boolean): string | undefined =>
  /^\/(grammar|files)\//.test(path) || (phone && path === '/progress') ? '/lessons' : undefined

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
                  isActive || belongsTo(pathname, false) === item.to ? 'bg-surface text-ink shadow-card' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'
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

      {/* iPhone tab bar */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-line bg-(--tabbar) backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5">
          {nav.slice(0, 2).map((item) => (
            <Tab key={item.to} {...item} also={belongsTo(pathname, true) === item.to} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={openAdd}
              aria-label="Add"
              className="-mt-5 grid size-14 place-items-center rounded-full bg-primary text-on-primary shadow-card ring-4 ring-paper transition active:scale-95"
            >
              <Plus className="size-7" strokeWidth={2.2} />
            </button>
          </div>
          {nav.slice(2).map((item) => (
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
        `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition ${
          isActive || also ? 'text-primary' : 'text-ink-soft'
        }`
      }
    >
      <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
      {label}
    </NavLink>
  )
}
