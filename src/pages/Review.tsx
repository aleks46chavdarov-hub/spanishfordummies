import { Layers } from 'lucide-react'
import { useAddSheet } from '../components/AddSheet'
import { EmptyState } from '../components/EmptyState'
import { Button, PageHeader, Segmented } from '../components/ui'
import { setPrefs, usePrefs, type StudyLang } from '../lib/prefs'

export function Review() {
  const openAdd = useAddSheet()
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
            { value: 'en', label: '🇬🇧 English' },
            { value: 'bg', label: '🇧🇬 Български' },
          ]}
        />
      </div>
      <EmptyState
        icon={Layers}
        title="No cards due"
        text="When you add words, they become flashcards. The app schedules each one right before you'd forget it."
        action={<Button onClick={openAdd}>Add words</Button>}
      />
    </>
  )
}
