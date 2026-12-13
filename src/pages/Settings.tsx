import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Download, Loader2, MonitorSmartphone, Upload, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Art } from '../components/Art'
import { Button, Card, PageHeader, SectionTitle, Segmented } from '../components/ui'
import { saveBackupFile } from '../lib/backup'
import { agoLabel } from '../lib/backupReminder'
import { importFromFile } from '../lib/importFile'
import { readWordFile, WORD_FILE_TYPES } from '../lib/fileImport'
import { db } from '../lib/db'
import { setPrefs, usePrefs, type StudyLang, type Theme } from '../lib/prefs'
import { canSpeak, speak, spanishVoices } from '../lib/speech'
import { toast } from '../lib/toast'

export function SettingsPage() {
  const { theme, studyLang, sessionSize, newPerDay, lastBackupAt } = usePrefs()
  const backupInfo = useLiveQuery(async () => (lastBackupAt ? agoLabel(lastBackupAt, Date.now()) : ''), [lastBackupAt])
  const { hash } = useLocation()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'import' | 'export' | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const counts = useLiveQuery(
    async () => ({ words: await db.entries.count(), lessons: await db.lessons.count(), sheets: await db.grammarSheets.count() }),
    [],
  )

  useEffect(() => {
    if (hash === '#data') document.getElementById('data')?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy('import')
    setResult(null)
    // Word lists (CSV, Excel, text) go to the Paste-a-list screen to be checked first.
    if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
      try {
        navigate('/add/list', { state: await readWordFile(file) })
      } catch (e) {
        setResult((e as Error).message)
      } finally {
        setBusy(null)
        if (fileRef.current) fileRef.current.value = ''
      }
      return
    }
    try {
      setResult(await importFromFile(file))
      toast('¡Listo! Import finished')
    } catch (e) {
      setResult((e as Error).message)
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function onExport() {
    setBusy('export')
    try {
      const how = await saveBackupFile()
      if (how !== 'cancelled') toast(how === 'shared' ? 'Backup ready' : 'Backup downloaded')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Ajustes" />

      <SectionTitle>Phone & computer</SectionTitle>
      <Link to="/sync" className="block rounded-3xl transition hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-primary">
        <Card className="flex items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <MonitorSmartphone className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Use it on your computer too</span>
            <span className="block text-sm leading-snug text-ink-soft">Send your notebook between your iPhone and your computer.</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
        </Card>
      </Link>

      <SectionTitle>Learning</SectionTitle>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-medium">Translation language</div>
          <div className="text-sm text-ink-soft">Shown first in lists and used for reviews.</div>
        </div>
        <Segmented<StudyLang>
          label="Translation language"
          value={studyLang}
          onChange={(v) => setPrefs({ studyLang: v })}
          options={[
            { value: 'bg', label: 'Български' },
            { value: 'en', label: 'English' },
          ]}
        />
      </Card>

      <Card className="mt-3 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-medium">Cards per session</div>
            <div className="text-sm text-ink-soft">About 4 cards a minute.</div>
          </div>
          <Segmented<string>
            label="Cards per session"
            value={String(sessionSize)}
            onChange={(v) => setPrefs({ sessionSize: Number(v) })}
            options={['10', '20', '30'].map((v) => ({ value: v, label: v }))}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-medium">New cards per day</div>
            <div className="text-sm text-ink-soft">More new cards = more reviews in the next days.</div>
          </div>
          <Segmented<string>
            label="New cards per day"
            value={String(newPerDay)}
            onChange={(v) => setPrefs({ newPerDay: Number(v) })}
            options={['5', '10', '15', '20'].map((v) => ({ value: v, label: v }))}
          />
        </div>
      </Card>

      <Pronunciation />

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

      <div id="data" className="scroll-mt-6">
        <SectionTitle>Your data</SectionTitle>
      </div>
      <Card>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Everything is stored on this device, including your review progress:{' '}
          <b className="text-ink">
            {counts?.words ?? 0} words, {counts?.lessons ?? 0} lessons, {counts?.sheets ?? 0} grammar sheets
          </b>
          . Save a backup to iCloud Drive now and then, so nothing is ever lost.
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm font-medium">
          <span className={`size-2.5 rounded-full ${lastBackupAt ? 'bg-success' : 'bg-accent'}`} aria-hidden="true" />
          {lastBackupAt
            ? `Last backup: ${new Date(lastBackupAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} (${backupInfo ?? ''})`
            : 'No backup yet on this device'}
        </p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={!!busy}>
            {busy === 'import' ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Upload className="size-5" aria-hidden="true" />}
            Import a file
          </Button>
          <Button variant="secondary" onClick={() => void onExport()} disabled={!!busy}>
            {busy === 'export' ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Download className="size-5" aria-hidden="true" />}
            Save a backup
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={`.json,application/json,${WORD_FILE_TYPES}`}
          className="hidden"
          aria-label="Choose a starter pack, backup or word list file"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {result && (
          <p role="status" className="mt-4 rounded-xl bg-success-soft px-3 py-2.5 text-sm font-medium text-success">
            {result}
          </p>
        )}
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          “Import a file” accepts your starter pack, a backup, or a word list (CSV, Excel, text) that you check before
          adding. Nothing you have is lost: what's new is added, and a word only changes if the file has a newer version
          of it. If a month goes by without a backup, Today shows a gentle reminder.
        </p>
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card className="flex items-center gap-4">
        <Art name="logomark" className="w-20 shrink-0" />
        <div>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            Español for Dummies works offline. Always open it from your home-screen icon so it's always the same notebook.
          </p>
          <Link to="/welcome" className="mt-2 inline-block min-h-9 py-1 text-sm font-semibold text-primary">
            Show the welcome tour
          </Link>
        </div>
      </Card>
      <p className="mt-3 px-1 text-sm leading-relaxed text-ink-soft">
        Thanks to: example sentences from{' '}
        <a href="https://tatoeba.org" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
          Tatoeba
        </a>{' '}
        (prepared by{' '}
        <a href="https://www.manythings.org/anki/" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
          manythings.org/anki
        </a>
        , CC BY 2.0). Translation suggestions from MyMemory. Photo scanning with Tesseract.
      </p>
    </>
  )
}

/** The Spanish voices on this device (they can arrive a moment after the page opens). */
function useSpanishVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState(spanishVoices)
  useEffect(() => {
    if (!canSpeak) return
    const update = () => setVoices(spanishVoices())
    window.speechSynthesis.addEventListener?.('voiceschanged', update)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', update)
  }, [])
  return voices
}

function Pronunciation() {
  const { voice } = usePrefs()
  const voices = useSpanishVoices()
  if (!canSpeak) return null
  return (
    <>
      <SectionTitle>Pronunciation</SectionTitle>
      <Card>
        <label htmlFor="voice" className="font-medium">
          Spanish voice
        </label>
        {voices.length ? (
          <div className="mt-2 flex gap-2">
            <select id="voice" className="input min-w-0 flex-1" value={voice} onChange={(e) => setPrefs({ voice: e.target.value })}>
              <option value="">Automatic ({voices[0].name})</option>
              {voices.map((v) => (
                <option key={v.voiceURI || v.name} value={v.name}>
                  {v.name} · {v.lang.replace('_', '-')}
                </option>
              ))}
            </select>
            <Button variant="secondary" className="shrink-0 px-4" onClick={() => speak('¡Hola! ¿Qué tal? Vivo en Madrid.')}>
              <Volume2 className="size-5" aria-hidden="true" /> Test
            </Button>
          </div>
        ) : (
          <p className="mt-1 text-sm text-ink-soft">This device has no Spanish voice, so words can't be read aloud here.</p>
        )}
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Voices marked es-ES speak Spain Spanish. On iPhone you can download a more natural one in Settings → Accessibility →
          Spoken Content → Voices → Spanish; it then shows up in this list.
        </p>
      </Card>
    </>
  )
}
