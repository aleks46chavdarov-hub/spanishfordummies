import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, GraduationCap } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import type { ArtName } from '../assets/art'
import { Art } from '../components/Art'
import { EmptyState } from '../components/EmptyState'
import { useSheet } from '../components/sheet-context'
import { Button, Card, PageHeader, SectionTitle, Segmented } from '../components/ui'
import { db } from '../lib/db'
import { setPrefs, usePrefs, type DirectionPref, type ReviewMode, type StudyLang } from '../lib/prefs'
import { formatInterval, lessonToRecap } from '../lib/review'
import { useQueueStats } from '../lib/useReview'

const modeHelp: Record<ReviewMode, string> = {
  flip: 'See the card, think of the answer, flip it, then say how well you knew it.',
  type: 'Type the answer. Accents are forgiven, but you’ll see a note.',
  choice: 'Pick the right answer from four. Easiest: good for brand-new words.',
}

export function Review() {
  const { openEntry } = useSheet()
  const navigate = useNavigate()
  const { studyLang, direction, mode, sessionSize } = usePrefs()
  const stats = useQueueStats()
  const wordCount = useLiveQuery(() => db.entries.count(), [])
  const recap = useLiveQuery(() => lessonToRecap(studyLang), [studyLang])
  const L = studyLang === 'bg' ? 'BG' : 'EN'
  const ready = stats ? stats.due + stats.fresh : 0
  const inSession = Math.min(ready, sessionSize)

  return (
    <>
      <PageHeader title="Review" subtitle="Repaso" action={!!wordCount && <Art name="onboardingReview" className="-mb-2 w-20 shrink-0 md:w-24" />} />

      {wordCount === 0 ? (
        <EmptyState
          art="emptyNotebook"
          title="Nothing to review yet"
          text="Every word you add becomes a flashcard, scheduled right before you'd forget it."
          action={<Button onClick={() => openEntry()}>Add a word</Button>}
        />
      ) : (
        <Card className="mt-4">
          {stats === undefined ? (
            <div className="h-40 animate-pulse rounded-2xl bg-surface-2" aria-hidden="true" />
          ) : ready > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 text-center">
                <Count value={stats.due} label="to review" />
                <Count value={stats.fresh} label="new today" />
              </div>
              <Button className="mt-5 w-full" onClick={() => navigate('/review/session')}>
                Start · {inSession} {inSession === 1 ? 'card' : 'cards'}
              </Button>
              <p className="mt-3 text-center text-sm text-ink-soft">About {Math.max(1, Math.round(inSession / 4))} min</p>
            </>
          ) : (
            <div className="flex flex-col items-center py-2 text-center">
              <Art name="emptyReviewDone" className="w-40" />
              <h2 className="mt-3 font-serif text-xl font-semibold">All caught up</h2>
              <p className="mt-1 max-w-xs text-[15px] leading-relaxed text-ink-soft">
                {stats.nextIn
                  ? `Next review in ${formatInterval(stats.nextIn)}. New words unlock again tomorrow.`
                  : 'New words unlock again tomorrow.'}
              </p>
            </div>
          )}
        </Card>
      )}

      {recap && <BeforeClass recap={recap} size={Math.min(recap.words, sessionSize)} />}

      <SectionTitle>How to study</SectionTitle>
      <Card className="space-y-5">
        <Row label="Study with">
          <Segmented<StudyLang>
            label="Translation language"
            value={studyLang}
            onChange={(v) => setPrefs({ studyLang: v })}
            options={[
              { value: 'bg', label: 'Български' },
              { value: 'en', label: 'English' },
            ]}
          />
        </Row>
        <Row label="Direction">
          <Segmented<DirectionPref>
            label="Direction"
            value={direction}
            onChange={(v) => setPrefs({ direction: v })}
            options={[
              { value: 'from-es', label: `ES → ${L}` },
              { value: 'to-es', label: `${L} → ES` },
              { value: 'mixed', label: 'Both' },
            ]}
          />
        </Row>
        <Row label="Answer by">
          <Segmented<ReviewMode>
            label="Answer by"
            value={mode}
            onChange={(v) => setPrefs({ mode: v })}
            options={[
              { value: 'flip', label: 'Flip' },
              { value: 'type', label: 'Typing' },
              { value: 'choice', label: 'Choice' },
            ]}
          />
        </Row>
        <p className="text-sm leading-relaxed text-ink-soft">{modeHelp[mode]}</p>
      </Card>

      <SectionTitle>Practice</SectionTitle>
      <Link
        to="/practice/exercises"
        className="mb-3 flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition hover:bg-surface-2"
      >
        <Art name="onboardingCapture" className="w-24 shrink-0" />
        <span className="min-w-0">
          <span className="block font-serif text-lg font-semibold leading-tight">Exercises</span>
          <span className="mt-1 block text-sm text-ink-soft">Like your homework: choose, fill in, translate, match. Checked for you.</span>
        </span>
      </Link>
      <div className="grid grid-cols-2 gap-3">
        <PracticeCard art="verbs" title="Verb trainer" text="Conjugate yo … ellos" to="/practice/verbs" />
        <PracticeCard art="numbersTime" title="Numbers & time" text="Write them in Spanish" to="/practice/numbers" />
      </div>
    </>
  )
}

/** A short recap of the latest lesson's words, whatever their schedule: handy right before the next class. */
function BeforeClass({ recap, size }: { recap: { id: string; title: string }; size: number }) {
  return (
    <Link
      to={`/review/session?lesson=${recap.id}`}
      state={{ from: '/review' }}
      className="mt-3 flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition hover:bg-surface-2"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-ink">
        <GraduationCap className="size-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wider text-ink-soft">Before class</span>
        <span className="block truncate font-semibold">Recap “{recap.title}”</span>
        <span className="block text-sm text-ink-soft">
          {size} {size === 1 ? 'word' : 'words'} · about {Math.max(1, Math.round(size / 4))} min
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
    </Link>
  )
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 py-4">
      <div className="font-serif text-4xl font-semibold">{value}</div>
      <div className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <span className="font-medium">{label}</span>
      {children}
    </div>
  )
}

function PracticeCard({ art, title, text, to }: { art: ArtName; title: string; text: string; to?: string }) {
  const body = (
    <>
      <Art name={art} className="w-28" />
      <h3 className="mt-2 font-serif text-lg font-semibold leading-tight">{title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{text}</p>
      {!to && <span className="mt-2 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink">Soon</span>}
    </>
  )
  const style = 'flex h-full flex-col items-center rounded-3xl border border-line bg-surface p-4 text-center shadow-card'
  return to ? (
    <Link to={to} className={`${style} transition hover:bg-surface-2`}>
      {body}
    </Link>
  ) : (
    <div className={style}>{body}</div>
  )
}
