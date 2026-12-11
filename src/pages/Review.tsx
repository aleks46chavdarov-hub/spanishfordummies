import { useSheet } from '../components/sheet-context'
import type { ArtName } from '../assets/art'
import { Art } from '../components/Art'
import { EmptyState } from '../components/EmptyState'
import { Button, Card, PageHeader, SectionTitle, Segmented } from '../components/ui'
import { setPrefs, usePrefs, type StudyLang } from '../lib/prefs'

export function Review() {
  const { openEntry } = useSheet()
  const { studyLang } = usePrefs()

  return (
    <>
      <PageHeader title="Review" subtitle="Repaso" />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ink-soft">Study with</span>
        <Segmented<StudyLang>
          label="Translation language"
          value={studyLang}
          onChange={(v) => setPrefs({ studyLang: v })}
          options={[
            { value: 'bg', label: '🇧🇬 Български' },
            { value: 'en', label: '🇬🇧 English' },
          ]}
        />
      </div>
      <EmptyState
        art="emptyReviewDone"
        title="Flashcards are coming"
        text="Next update: every word becomes a flashcard, scheduled right before you'd forget it."
        action={<Button onClick={() => openEntry()}>Add a word</Button>}
      />

      <SectionTitle>Practice</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <PracticeCard art="verbs" title="Verb trainer" text="Conjugate yo … ellos" />
        <PracticeCard art="numbersTime" title="Numbers & time" text="Write them in Spanish" />
      </div>
    </>
  )
}

function PracticeCard({ art, title, text }: { art: ArtName; title: string; text: string }) {
  return (
    <Card className="flex flex-col items-center p-4 text-center">
      <Art name={art} className="w-28" />
      <h3 className="mt-2 font-serif text-lg font-semibold leading-tight">{title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{text}</p>
      <span className="mt-2 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink">Soon</span>
    </Card>
  )
}
