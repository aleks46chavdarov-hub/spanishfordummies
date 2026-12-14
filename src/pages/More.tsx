import { ChevronRight, Layers, MessagesSquare, MonitorSmartphone, Settings, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Card, PageHeader } from '../components/ui'

const items: { to: string; title: string; text: string; icon: LucideIcon }[] = [
  { to: '/phrases', title: 'Useful phrases', text: 'Everyday Spanish by situation: class, café, shopping…', icon: MessagesSquare },
  { to: '/review', title: 'Review options', text: 'Language, direction, typing or choice, and the before-class recap', icon: Layers },
  { to: '/sync', title: 'Phone & computer', text: 'Send your notebook to the other device', icon: MonitorSmartphone },
  { to: '/settings', title: 'Settings', text: 'Backups, import, pronunciation, theme', icon: Settings },
]

/** On the phone: the things that don't need a tab of their own. */
export function More() {
  return (
    <>
      <PageHeader title="More" hand="Más" />
      <Card className="overflow-hidden p-0">
        <ul className="divide-y divide-line">
          {items.map(({ to, title, text, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex min-h-16 items-center gap-4 px-5 py-3 transition hover:bg-surface-2">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                  <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-ink-soft">{text}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
