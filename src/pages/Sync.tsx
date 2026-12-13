import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownToLine, ArrowUpFromLine, Check, Copy, Laptop, Loader2, ShieldCheck, Smartphone } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Art } from '../components/Art'
import { Button, Card, PageHeader, SectionTitle } from '../components/ui'
import { db } from '../lib/db'
import { deviceName, isMobile } from '../lib/install'
import { usePrefs } from '../lib/prefs'
import { receiveNotebook, sendNotebook, whenLabel, type Received } from '../lib/sync'
import { toast } from '../lib/toast'

/** Phone & computer: send this notebook to the other device, or merge the one it sent. */
export function SyncPage() {
  const { lastSentAt, lastGotAt, lastGotFrom } = usePrefs()
  const [mobile] = useState(() => isMobile())
  const [me] = useState(() => deviceName())
  const other = mobile ? 'computer' : 'phone'
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'send' | 'get' | null>(null)
  const [got, setGot] = useState<Received | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function onSend() {
    setBusy('send')
    setError(null)
    try {
      const how = await sendNotebook()
      if (how === 'shared') toast(`Sent. Now tap “Get” on your ${other}.`, undefined, 5000)
      if (how === 'downloaded') toast(`Saved in Downloads. Now get it on your ${other}.`, undefined, 5000)
    } catch {
      setError('The notebook could not be sent. Try again.')
    } finally {
      setBusy(null)
    }
  }

  async function onGet(file: File | undefined) {
    if (!file) return
    setBusy('get')
    setError(null)
    setGot(null)
    try {
      setGot(await receiveNotebook(file))
      toast('¡Listo! Both notebooks are the same now')
    } catch (e) {
      setError((e as Error).message || 'This file could not be read. Try again.')
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const Device = mobile ? Smartphone : Laptop
  // A new device has nothing to send: there, "Get" comes first. Hidden for the moment it takes to count.
  const empty = useLiveQuery(async () => (await db.entries.count()) + (await db.lessons.count()) === 0)
  const send = (
    <Button key="send" variant={empty ? 'secondary' : 'primary'} onClick={() => void onSend()} disabled={!!busy}>
      {busy === 'send' ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ArrowUpFromLine className="size-5" aria-hidden="true" />}
      Send to my {other}
    </Button>
  )
  const get = (
    <Button key="get" variant={empty ? 'primary' : 'secondary'} onClick={() => fileRef.current?.click()} disabled={!!busy}>
      {busy === 'get' ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ArrowDownToLine className="size-5" aria-hidden="true" />}
      Get from my {other}
    </Button>
  )
  return (
    <>
      <PageHeader title="Phone & computer" subtitle="Tus dispositivos" action={<Art name="offline" className="-mb-2 w-20 shrink-0 md:w-24" />} />
      <p className="px-1 text-[15px] leading-relaxed text-ink-soft">
        One notebook on your iPhone and your computer. Send it from the device you used last, then get it on the other one.
      </p>

      <Card className="mt-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Device className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold">This {me}</h2>
            <p className="text-sm leading-snug text-ink-soft">
              {empty ? (
                `No words here yet: get your ${other}’s notebook`
              ) : (
                <>
                  {lastSentAt ? `Sent ${whenLabel(lastSentAt)}` : 'Not sent yet'}
                  {' · '}
                  {lastGotAt ? `got ${whenLabel(lastGotAt)}${lastGotFrom ? ` from your ${lastGotFrom}` : ''}` : 'nothing received yet'}
                </>
              )}
            </p>
          </div>
        </div>
        <div className={`mt-5 grid gap-2 sm:grid-cols-2 ${empty === undefined ? 'invisible' : ''}`}>{empty ? [get, send] : [send, get]}</div>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label={`Choose the file from your ${other}`}
          onChange={(e) => void onGet(e.target.files?.[0])}
        />
        {got && (
          <div role="status" className="mt-4 rounded-xl bg-success-soft px-3.5 py-3 text-sm leading-relaxed text-success">
            <p className="flex items-center gap-1.5 font-semibold">
              <Check className="size-4 shrink-0" aria-hidden="true" />
              {got.from ? `From your ${got.from}` : 'From the backup'}
              {got.sentAt ? `, sent ${whenLabel(got.sentAt)}` : ''}
            </p>
            <p className="mt-0.5 font-medium">
              {got.summary ? `${got.summary[0].toUpperCase()}${got.summary.slice(1)}.` : 'Already up to date: nothing new in this file.'}
              {got.result.skipped ? ` ${got.result.skipped} ${got.result.skipped === 1 ? 'word was' : 'words were'} already here.` : ''}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-fem-soft px-3.5 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </Card>

      <SectionTitle>How it works</SectionTitle>
      <Card>
        <ol className="space-y-5">{mobile ? <PhoneSteps /> : <ComputerSteps windows={me === 'Windows computer'} />}</ol>
      </Card>

      <Card className="mt-3 flex items-start gap-3">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
        <p className="text-[15px] leading-relaxed text-ink-soft">
          <b className="text-ink">Nothing is lost.</b> New words, lessons, photos and files are added. If a word changed on both
          devices, the newest change wins. Reviews from both count, and what you deleted stays deleted. The file is a full
          backup too.
        </p>
      </Card>

      {!mobile && (
        <p className="mt-4 px-1 text-sm leading-relaxed text-ink-soft">
          Use the same browser on this computer every time: the notebook lives in that browser. For an app icon, use the
          install button in the address bar (Chrome, Edge), or File → Add to Dock (Safari on a Mac).
        </p>
      )}
    </>
  )
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-bold text-ink" aria-hidden="true">
        {n}
      </span>
      <div className="min-w-0 pt-0.5 text-[15px] leading-relaxed text-ink-soft">{children}</div>
    </li>
  )
}

function PhoneSteps() {
  return (
    <>
      <Step n={1}>
        Tap <b className="text-ink">Send to my computer</b>, then <b className="text-ink">AirDrop</b> it to your Mac or{' '}
        <b className="text-ink">Save to Files</b> in iCloud Drive.
      </Step>
      <Step n={2}>
        On the computer, open the app and tap <b className="text-ink">Get from my phone</b>. Choose the newest file: its name has
        the device and the time.
        <AppLink />
      </Step>
      <Step n={3}>
        Used the computer? Tap <b className="text-ink">Send to my phone</b> there, then <b className="text-ink">Get from my computer</b> here.
      </Step>
    </>
  )
}

function ComputerSteps({ windows }: { windows: boolean }) {
  return (
    <>
      <Step n={1}>
        On your iPhone, open the app and go to Settings → <b className="text-ink">Phone & computer</b> →{' '}
        <b className="text-ink">Send to my computer</b>. {windows ? 'Save it to iCloud Drive or email it to yourself.' : 'AirDrop it to this Mac or save it to iCloud Drive.'}
      </Step>
      <Step n={2}>
        Here, tap <b className="text-ink">Get from my phone</b> and choose that file ({windows ? 'iCloud Drive or Downloads' : 'Downloads or iCloud Drive'}).
      </Step>
      <Step n={3}>
        Done here? Tap <b className="text-ink">Send to my phone</b>: the file goes to Downloads.{' '}
        {windows ? 'Put it in iCloud Drive or email it to yourself' : 'AirDrop it to your iPhone or put it in iCloud Drive'}, then on the
        iPhone tap <b className="text-ink">Get from my computer</b>.
      </Step>
    </>
  )
}

/** The app's address, with a Copy button (to open it on the computer). */
function AppLink() {
  const url = `${location.origin}${import.meta.env.BASE_URL}`
  const [host, path] = url.replace(/^https?:\/\//, '').replace(/\/$/, '').split(/\/(.*)/)
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast(url)
    }
  }
  return (
    <span className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl bg-surface-2 py-1 pl-3 pr-1">
      <span className="text-sm font-semibold text-ink">
        {host}
        <wbr />
        {path ? `/${path}` : ''}
      </span>
      <button
        type="button"
        onClick={() => void copy()}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-primary hover:bg-paper"
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </span>
  )
}
