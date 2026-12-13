import { useLiveQuery } from 'dexie-react-hooks'
import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { ArtName } from '../assets/art'
import { Art } from '../components/Art'
import { Wordmark } from '../components/Logo'
import { Button } from '../components/ui'
import { db } from '../lib/db'
import { importFromFile } from '../lib/importFile'
import { isMobile } from '../lib/install'
import { setPrefs } from '../lib/prefs'
import { toast } from '../lib/toast'

const slides: { art: ArtName; title: string; text: string }[] = [
  {
    art: 'onboardingCapture',
    title: 'Catch every word',
    text: 'Type it, paste a list or snap your class notes. Bulgarian and English translations side by side.',
  },
  {
    art: 'onboardingReview',
    title: 'Review a little, remember a lot',
    text: 'Short sessions of about five minutes. Each card comes back right before you would forget it.',
  },
  {
    art: 'onboardingProgress',
    title: 'See where you stand',
    text: 'A calendar of your lessons, new words and reviews. No streaks, no guilt.',
  },
]

/** First-run welcome tour: a hero page, three short slides, then import the starter pack or start empty. */
export function Welcome() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const words = useLiveQuery(() => db.entries.count(), [])
  const [computer] = useState(() => !isMobile())

  useEffect(() => {
    if (step > 0) headingRef.current?.focus()
  }, [step])

  const finish = () => {
    setPrefs({ welcomed: true })
    navigate('/', { replace: true })
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      toast(await importFromFile(file), undefined, 6000)
      finish()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const slide = slides[step - 1]
  const last = step === slides.length

  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col px-6">
      {step === 0 ? (
        <div className="animate-fade flex flex-1 flex-col">
          <div className="relative mt-4">
            <Art name="hero" className="mx-auto w-full max-w-[min(22rem,40dvh)]" />
            <div className="on-art absolute inset-x-0 top-[6%] px-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em]">Bienvenido a</p>
              <h1 className="mt-1 font-serif text-[32px] font-semibold leading-tight tracking-tight">
                Español for Dummies
              </h1>
            </div>
          </div>
          <p className="mt-5 text-center text-[17px] leading-relaxed text-ink-soft">
            Your own Spanish notebook: the words from your lessons, reviewed at the right time.
          </p>
          <div className="mt-auto pb-6 pt-6">
            <Button className="w-full" onClick={() => setStep(1)}>
              Get started
            </Button>
          </div>
        </div>
      ) : (
        <div key={step} className="animate-fade flex flex-1 flex-col">
          <div className="flex min-h-14 items-center justify-between">
            <Wordmark />
            {!last && (
              <button onClick={() => setStep(slides.length)} className="min-h-11 px-2 text-[15px] font-semibold text-ink-soft">
                Skip
              </button>
            )}
          </div>
          <Art name={slide.art} className="mx-auto mt-4 w-[min(16rem,36dvh)] max-w-full" />
          <p className="sr-only">
            Step {step} of {slides.length}
          </p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-center font-serif text-[28px] font-semibold leading-tight outline-none">
            {slide.title}
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-center text-[17px] leading-relaxed text-ink-soft">{slide.text}</p>
          <div className="mt-6 flex justify-center gap-2" aria-hidden="true">
            {slides.map((_, i) => (
              <span key={i} className={`h-2 rounded-full transition-all ${i === step - 1 ? 'w-6 bg-primary' : 'w-2 bg-line'}`} />
            ))}
          </div>

          <div className="mt-auto flex flex-col gap-2 pb-6 pt-6">
            {last ? (
              <>
                {error && (
                  <p role="alert" className="mb-2 rounded-xl bg-primary-soft px-3 py-2.5 text-sm font-medium text-danger">
                    {error}
                  </p>
                )}
                {words ? (
                  // Seeing the tour again from Settings: the notebook already has words.
                  <Button onClick={finish}>Back to my notebook</Button>
                ) : (
                  <>
                    {computer && (
                      // On a computer, the notebook usually comes from the iPhone.
                      <Button
                        onClick={() => {
                          setPrefs({ welcomed: true })
                          navigate('/sync', { replace: true })
                        }}
                        disabled={busy}
                      >
                        Get my iPhone's notebook
                      </Button>
                    )}
                    <Button variant={computer ? 'secondary' : 'primary'} onClick={() => fileRef.current?.click()} disabled={busy}>
                      {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                      Import my starter pack
                    </Button>
                    <Button variant="secondary" onClick={finish} disabled={busy}>
                      Start with an empty notebook
                    </Button>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Choose your starter pack file"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
              </>
            ) : (
              <Button onClick={() => setStep(step + 1)}>Next</Button>
            )}
            <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={busy}>
              Back
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
