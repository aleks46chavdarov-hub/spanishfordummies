import { Card, PageHeader, SectionTitle, Segmented } from '../components/ui'
import { setPrefs, usePrefs, type StudyLang, type Theme } from '../lib/prefs'

export function SettingsPage() {
  const { theme, studyLang } = usePrefs()
  return (
    <>
      <PageHeader title="Settings" subtitle="Ajustes" />

      <SectionTitle>Appearance</SectionTitle>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-medium">Theme</span>
        <Segmented<Theme>
          label="Theme"
          value={theme}
          onChange={(v) => setPrefs({ theme: v })}
          options={[
            { value: 'system', label: 'Auto' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Card>

      <SectionTitle>Learning</SectionTitle>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-medium">Translation language</div>
          <div className="text-sm text-ink-soft">Used for reviews. You can store both.</div>
        </div>
        <Segmented<StudyLang>
          label="Translation language"
          value={studyLang}
          onChange={(v) => setPrefs({ studyLang: v })}
          options={[
            { value: 'en', label: 'English' },
            { value: 'bg', label: 'Български' },
          ]}
        />
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Español for Dummies keeps everything on this device. Open it from your home-screen icon so your notebook is always
          the same one. Backups to iCloud Drive are coming soon.
        </p>
      </Card>
    </>
  )
}
