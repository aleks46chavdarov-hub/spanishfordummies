import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Ellipsis, HardDriveDownload, Loader2, NotebookPen, Share } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import type { ArtName } from '../assets/art'
import { Art } from '../components/Art'
import { LogoMark } from '../components/Logo'
import { useSheet } from '../components/sheet-context'
import { buttonClass } from '../components/button-class'
import { Button, Card, PageHeader, SectionTitle } from '../components/ui'
import { WordRow } from '../components/WordRow'
import { greeting, spanishLongDate } from '../lib/dates'
import { db } from '../lib/db'
import { statusByEntry } from '../lib/progress'
import { createLesson, lessonDateLabel } from '../lib/lessons'
import { useOnline } from '../lib/online'
import { useQueueStats } from '../lib/useReview'
import { setPrefs, usePrefs } from '../lib/prefs'
import { agoLabel, SNOOZE_DAYS, useBackupNudge } from '../lib/backupReminder'
import { inIosBrowser, isMobile } from '../lib/install'
import { toast } from '../lib/toast'

export function Today() {
  const { openEntry, openWord } = useSheet()
  const { studyLang, welcomed, sessionSize } = usePrefs()
  const online = useOnline()
  const stats = useQueueStats()
  const ready = stats ? stats.due + stats.fresh : 0
  const navigate = useNavigate()
  const count = useLiveQuery(() => db.entries.count(), [])
  const recent = useLiveQuery(() => db.entries.orderBy('createdAt').reverse().limit(5).toArray(), [])
  // null = no lessons yet (undefined = still loading).
  const lastLesson = useLiveQuery(() => db.lessons.orderBy('date').last().then((l) => l ?? null), [])

  if (count === 0 && !welcomed) return <Navigate to="/welcome" replace />
  // Wait for the numbers instead of flashing "Start your notebook" while they load.
  const loading = count === undefined || (count > 0 && stats === undefined)
  const cardArt: ArtName = !count ? 'emptyNotebook' : ready > 0 ? 'onboardingReview' : 'emptyReviewDone'

  return (
    <>
      <PageHeader
        hand={`¡${greeting()}!`}
        title="Today"
        subtitle={spanishLongDate()}
        tools={
          <div className="flex md:hidden">
            <Link to="/more" aria-label="More: review options, phone & computer, settings" className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
              <Ellipsis className="size-6" strokeWidth={1.8} />
            </Link>
          </div>
        }
      />

      <InstallHint />
      <SyncHint />

      {!online && (
        <Card className="mt-4 flex items-center gap-4 py-4">
          <Art name="offline" className="w-16 shrink-0" />
          <p className="text-[15px] leading-relaxed text-ink-soft" role="status">
            <b className="text-ink">You're offline.</b> Everything still works. Translation suggestions come back when
            you're online.
          </p>
        </Card>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-surface-2" aria-hidden="true" />
      ) : (
        <Card>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              {count && ready > 0 ? (
                <>
                  <div className="font-serif text-[56px] font-bold leading-none tracking-tight tabular-nums">{ready}</div>
                  <h2 className="mt-1.5 text-[17px] font-semibold">{ready === 1 ? 'card' : 'cards'} ready</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                    {stats!.due > 0 && `${stats!.due} to review`}
                    {stats!.due > 0 && stats!.fresh > 0 && ' · '}
                    {stats!.fresh > 0 && `${stats!.fresh} new`}. About {Math.max(1, Math.round(Math.min(ready, sessionSize) / 4))} min.
                  </p>
                </>
              ) : count ? (
                <>
                  <div className="font-serif text-[56px] font-bold leading-none tracking-tight">0</div>
                  <h2 className="mt-1.5 text-[17px] font-semibold">cards ready</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">All caught up. ¡Muy bien! Add the words from your next lesson.</p>
                </>
              ) : (
                <>
                  <h2 className="font-serif text-2xl font-bold">Start your notebook</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                    Add your first word, or import your starter pack with everything from your notes.
                  </p>
                </>
              )}
            </div>
            <Art name={cardArt} className="-mr-1 w-24 shrink-0 sm:w-28" />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {count && ready > 0 ? (
              <Button className="min-h-13 text-[17px]" onClick={() => navigate('/review/session')}>
                Start review
              </Button>
            ) : (
              <Button onClick={() => openEntry()}>Add a word</Button>
            )}
            {count === 0 && (
              <Link to="/settings#data" className={buttonClass('secondary')}>
                Import starter pack
              </Link>
            )}
          </div>
          {!!count && (
            <Link to="/review" className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary">
              Review options and before-class recap <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </Card>
      )}

      {!!count && <TodayStats words={count} />}

      <BackupNudge />

      <SectionTitle
        action={
          count ? (
            <Link to="/notebook" className="text-sm font-semibold text-primary">
              See all
            </Link>
          ) : undefined
        }
      >
        Recently added
      </SectionTitle>
      {recent === undefined ? (
        <div className="h-40 animate-pulse rounded-3xl bg-surface-2" aria-hidden="true" />
      ) : recent.length > 0 ? (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-line">
            {recent.map((e) => (
              <WordRow key={e.id} e={e} studyLang={studyLang} onOpen={() => openWord(e.id)} />
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="py-4 text-[15px] text-ink-soft">New words will show up here.</Card>
      )}

      <SectionTitle
        action={
          <Link to="/lessons" className="text-sm font-semibold text-primary">
            All notes
          </Link>
        }
      >
        Last lesson
      </SectionTitle>
      {lastLesson === undefined ? (
        <div className="h-[74px] animate-pulse rounded-3xl bg-surface-2" aria-hidden="true" />
      ) : lastLesson ? (
        <Link to={`/lessons/${lastLesson.id}`} className="block">
          <Card className="flex items-center gap-4 py-4 transition hover:bg-surface-2">
            <NotebookPen className="size-6 shrink-0 text-primary" strokeWidth={1.8} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-sm text-ink-soft">{lessonDateLabel(lastLesson.date)}</div>
              <div className="truncate font-semibold">{lastLesson.title}</div>
            </div>
            <ChevronRight className="size-5 text-ink-soft" aria-hidden="true" />
          </Card>
        </Link>
      ) : (
        <Card className="flex items-center gap-4 py-4">
          <NotebookPen className="size-6 shrink-0 text-ink-soft" strokeWidth={1.6} aria-hidden="true" />
          <p className="flex-1 text-[15px] text-ink-soft">Log a lesson to keep notes and words together.</p>
          <Button variant="secondary" className="px-4" onClick={async () => navigate(`/lessons/${await createLesson()}`)}>
            Log
          </Button>
        </Card>
      )}
    </>
  )
}

/** Three small numbers under the main card: words, known words and today's reviews (no streaks, no guilt). */
function TodayStats({ words }: { words: number }) {
  const known = useLiveQuery(() => db.cards.toArray().then((c) => [...statusByEntry(c).values()].filter((s) => s === 'known').length), [])
  const reviewed = useLiveQuery(() => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    return db.reviewLogs.where('reviewedAt').aboveOrEqual(start.getTime()).count()
  }, [])
  const stat = (value: number | undefined, label: string, to: string) => (
    <Link to={to} className="rounded-2xl border border-line bg-surface px-3.5 py-3 transition hover:bg-surface-2">
      <b className="block font-serif text-[26px] font-bold leading-tight tabular-nums">{value ?? '–'}</b>
      <span className="block text-[13px] leading-tight text-ink-soft">{label}</span>
    </Link>
  )
  return (
    <div className="mt-3 grid grid-cols-3 gap-2.5">
      {stat(words, words === 1 ? 'word saved' : 'words saved', '/notebook')}
      {stat(known, 'known well', '/notebook?status=known')}
      {stat(reviewed, 'reviews today', '/progress')}
    </div>
  )
}

/** In iPhone Safari: how to put the app on the Home Screen (its notebook is separate from Safari's). */
function InstallHint() {
  const { installHintHidden } = usePrefs()
  const [show] = useState(inIosBrowser)
  if (installHintHidden || !show) return null
  return (
    <Card className="mt-4">
      <div className="flex items-start gap-4">
        <LogoMark className="size-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold">Put it on your Home Screen</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
            In Safari, tap Share <Share className="inline size-4 align-[-2px] text-ink" aria-hidden="true" />, then “Add to
            Home Screen”. Always open Español from there: Safari keeps a separate notebook.
          </p>
        </div>
      </div>
      <Button variant="secondary" className="mt-4 w-full" onClick={() => setPrefs({ installHintHidden: true })}>
        Got it
      </Button>
    </Card>
  )
}

/** On a computer that has never got the phone's notebook: how to bring it here. */
function SyncHint() {
  const { syncHintHidden, lastGotAt } = usePrefs()
  const [computer] = useState(() => !isMobile())
  if (syncHintHidden || lastGotAt || !computer) return null
  return (
    <Card className="mt-4">
      <div className="flex items-start gap-4">
        <Art name="offline" className="w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-semibold">Using your iPhone too?</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
            Bring your phone's notebook to this computer, and keep the two the same.
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link to="/sync" className={buttonClass('primary')}>
          Show me how
        </Link>
        <Button variant="secondary" onClick={() => setPrefs({ syncHintHidden: true })}>
          Not now
        </Button>
      </div>
    </Card>
  )
}

/** The gentle monthly backup reminder (only when a backup is overdue and something changed). */
function BackupNudge() {
  const nudge = useBackupNudge()
  const [busy, setBusy] = useState(false)
  if (!nudge?.kind) return null

  async function save() {
    setBusy(true)
    try {
      // Loaded on tap: the backup code isn't needed to show Today.
      const { saveBackupFile } = await import('../lib/backup')
      const how = await saveBackupFile()
      if (how !== 'cancelled') toast(how === 'shared' ? 'Backup ready. ¡Gracias!' : 'Backup downloaded')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mt-4">
      <div className="flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-success-soft">
          <HardDriveDownload className="size-6 text-success" strokeWidth={1.8} aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h2 className="font-serif text-xl font-semibold">Time for a backup?</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
            {nudge.kind === 'never'
              ? 'Your notebook lives only on this phone. Save a copy to iCloud Drive or Files, just in case.'
              : `Your last backup was ${agoLabel(nudge.lastBackupAt, nudge.now)}. Save a fresh copy to iCloud Drive or Files.`}
          </p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setPrefs({ backupSnoozedUntil: nudge.now + SNOOZE_DAYS * 86_400_000 })}>
          Later
        </Button>
        <Button onClick={() => void save()} disabled={busy}>
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          Save a backup
        </Button>
      </div>
    </Card>
  )
}
