import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, ChevronRight, GraduationCap, HardDriveDownload, Layers, Loader2, Settings } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Art } from '../components/Art'
import { useSheet } from '../components/sheet-context'
import { buttonClass } from '../components/button-class'
import { Button, Card, PageHeader, SectionTitle } from '../components/ui'
import { WordRow } from '../components/WordRow'
import { greeting, spanishLongDate } from '../lib/dates'
import { db } from '../lib/db'
import { createLesson, lessonDateLabel } from '../lib/lessons'
import { useOnline } from '../lib/online'
import { useQueueStats } from '../lib/useReview'
import { setPrefs, usePrefs } from '../lib/prefs'
import { agoLabel, SNOOZE_DAYS, useBackupNudge } from '../lib/backupReminder'
import { saveBackupFile } from '../lib/backup'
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
  const lastLesson = useLiveQuery(() => db.lessons.orderBy('date').last(), [])

  if (count === 0 && !welcomed) return <Navigate to="/welcome" replace />

  return (
    <>
      <PageHeader
        subtitle={spanishLongDate()}
        title={`${greeting()} 👋`}
        tools={
          <div className="flex md:hidden">
            <Link to="/progress" aria-label="Progress and calendar" className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
              <CalendarDays className="size-6" strokeWidth={1.8} />
            </Link>
            <Link to="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-surface-2">
              <Settings className="size-6" strokeWidth={1.8} />
            </Link>
          </div>
        }
      />

      {!online && (
        <Card className="mt-4 flex items-center gap-4 py-4" >
          <Art name="offline" className="w-16 shrink-0" />
          <p className="text-[15px] leading-relaxed text-ink-soft" role="status">
            <b className="text-ink">You're offline.</b> Everything still works. Translation suggestions come back when
            you're online.
          </p>
        </Card>
      )}

      <Card className="mt-4">
        <div className="flex items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft">
            <Layers className="size-6 text-ink" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="flex-1">
            {count && ready > 0 ? (
              <>
                <h2 className="font-serif text-xl font-semibold">
                  {ready} {ready === 1 ? 'card' : 'cards'} ready
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                  {stats!.due > 0 && `${stats!.due} to review`}
                  {stats!.due > 0 && stats!.fresh > 0 && ' · '}
                  {stats!.fresh > 0 && `${stats!.fresh} new`}. About {Math.max(1, Math.round(Math.min(ready, sessionSize) / 4))} min.
                </p>
              </>
            ) : count ? (
              <>
                <h2 className="font-serif text-xl font-semibold">
                  {count} {count === 1 ? 'word' : 'words'} in your notebook
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                  {stats ? 'All caught up for now. ¡Muy bien! Add the words from your next lesson.' : ' '}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-serif text-xl font-semibold">Start your notebook</h2>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                  Add your first word, or import your starter pack with everything from your notes.
                </p>
              </>
            )}
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2">
          {count && ready > 0 ? (
            <>
              <Button onClick={() => navigate('/review/session')}>Start review</Button>
              <Button variant="secondary" onClick={() => openEntry()}>
                Add a word
              </Button>
            </>
          ) : (
            <Button onClick={() => openEntry()}>Add a word</Button>
          )}
          {count === 0 && (
            <Link to="/settings#data" className={buttonClass('secondary')}>
              Import starter pack
            </Link>
          )}
        </div>
      </Card>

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
      {recent && recent.length > 0 ? (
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
            All lessons
          </Link>
        }
      >
        Last lesson
      </SectionTitle>
      {lastLesson ? (
        <Link to={`/lessons/${lastLesson.id}`} className="block">
          <Card className="flex items-center gap-4 py-4 transition hover:bg-surface-2">
            <GraduationCap className="size-6 shrink-0 text-primary" strokeWidth={1.8} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-sm text-ink-soft">{lessonDateLabel(lastLesson.date)}</div>
              <div className="truncate font-semibold">{lastLesson.title}</div>
            </div>
            <ChevronRight className="size-5 text-ink-soft" aria-hidden="true" />
          </Card>
        </Link>
      ) : (
        <Card className="flex items-center gap-4 py-4">
          <GraduationCap className="size-6 shrink-0 text-ink-soft" strokeWidth={1.6} aria-hidden="true" />
          <p className="flex-1 text-[15px] text-ink-soft">Log a lesson to keep notes and words together.</p>
          <Button variant="secondary" className="px-4" onClick={async () => navigate(`/lessons/${await createLesson()}`)}>
            Log
          </Button>
        </Card>
      )}
    </>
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
