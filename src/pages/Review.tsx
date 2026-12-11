import { Layers } from 'lucide-react'
import { useSheet } from '../components/sheet-context'
import { EmptyState } from '../components/EmptyState'
import { Button, PageHeader, Segmented } from '../components/ui'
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
        icon={Layers}
        title="Flashcards are coming"
        text="Next update: every word becomes a flashcard, scheduled right before you'd forget it."
        action={<Button onClick={() => openEntry()}>Add a word</Button>}
      />
    </>
  )
}
