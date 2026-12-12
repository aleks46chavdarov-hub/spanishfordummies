/** Spanish (Spain) pronunciation with the device's built-in voices. Free and offline on iPhone. */
import { getPrefs } from './prefs'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

// Character and sound-effect voices some devices list for every language: never picked by themselves.
const NOVELTY = /grandma|grandpa|abuel|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i

function score(v: SpeechSynthesisVoice): number {
  let s = 0
  if (/^es[-_]ES$/i.test(v.lang)) s += 100 // Spain first
  if (/premium|enhanced|mejorad|neural|natural/i.test(v.name)) s += 20
  if (/m[oó]nica|jorge|marisol|luc[ií]a|elvira|[aá]lvaro|pablo|helena|laura|conchita|enrique/i.test(v.name)) s += 10
  if (v.localService) s += 5 // works offline
  if (NOVELTY.test(v.name)) s -= 80
  return s
}

/** The Spanish voices on this device, best first (Spain before Latin America, natural voices first). */
export function spanishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak) return []
  return window.speechSynthesis
    .getVoices()
    .filter((v) => /^es([-_]|$)/i.test(v.lang))
    .sort((a, b) => score(b) - score(a))
}

/** The voice in use: the one chosen in Settings, or the best one. */
export function currentVoice(): SpeechSynthesisVoice | undefined {
  const voices = spanishVoices()
  const chosen = getPrefs().voice
  return (chosen && voices.find((v) => v.name === chosen)) || voices[0]
}

/** Must be called from a tap (iOS only allows speech after a user gesture). */
export function speak(text: string) {
  if (!canSpeak || !text.trim()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  const voice = currentVoice()
  if (voice) u.voice = voice
  u.rate = 0.9
  window.speechSynthesis.speak(u)
}
