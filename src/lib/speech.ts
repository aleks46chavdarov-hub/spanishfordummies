/** Spanish (Spain) pronunciation with the device's built-in voices. Free and offline on iPhone. */
let voice: SpeechSynthesisVoice | undefined

function pickVoice() {
  const voices = window.speechSynthesis.getVoices()
  voice = voices.find((v) => v.lang === 'es-ES') ?? voices.find((v) => v.lang.startsWith('es'))
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

if (canSpeak) {
  pickVoice()
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

/** Must be called from a tap (iOS only allows speech after a user gesture). */
export function speak(text: string) {
  if (!canSpeak || !text.trim()) return
  window.speechSynthesis.cancel()
  if (!voice) pickVoice()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  if (voice) u.voice = voice
  u.rate = 0.9
  window.speechSynthesis.speak(u)
}
