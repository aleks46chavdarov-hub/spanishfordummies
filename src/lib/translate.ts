import { fold } from './text'

export type TLang = 'es' | 'bg' | 'en'

const CACHE_KEY = 'efd.tcache'
const MAX_CACHE = 500

function readCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

/**
 * Free, keyless translation suggestion (MyMemory). Only the single word/phrase is sent.
 * Returns null when offline, on errors, or when there's no useful answer: manual entry always works.
 */
export async function suggestTranslation(text: string, from: TLang, to: TLang): Promise<string | null> {
  const q = text.trim()
  if (!q || from === to) return null
  const key = `${from}|${to}|${fold(q)}`
  const cache = readCache()
  if (cache[key]) return cache[key]
  if (!navigator.onLine) return null

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 7000)
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${from}|${to}`
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) return null
    const json = await res.json()
    const out = decodeEntities(String(json?.responseData?.translatedText ?? '')).trim()
    if (!out || /MYMEMORY|QUERY LENGTH|INVALID/i.test(out) || fold(out) === fold(q)) return null
    const keys = Object.keys(cache)
    if (keys.length >= MAX_CACHE) delete cache[keys[0]]
    cache[key] = out
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
    return out
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
