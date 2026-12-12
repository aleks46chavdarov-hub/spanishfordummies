import type { EntryDraft } from './entries'

/**
 * The unfinished new word, kept on the phone while you type. iOS may close the app in the background (a call,
 * the camera, another app) and an update reloads it: the word you were typing comes back next time you tap +.
 */
const KEY = 'efd.draft'
/** An older draft isn't brought back (it was probably abandoned). */
const MAX_AGE = 3 * 86_400_000

export interface SavedDraft {
  draft: EntryDraft
  tags: string
  /** Type and gender were set by hand ("Change"). */
  manual: boolean
  at: number
}

export function hasContent(d: EntryDraft, tags = ''): boolean {
  return [d.spanish, d.bg, d.en, d.feminine, d.exampleEs, d.exampleBg, d.exampleEn, d.notes, tags].some((s) => !!s?.trim())
}

export function loadDraft(now = Date.now()): SavedDraft | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SavedDraft | null
    return s?.draft && now - s.at < MAX_AGE && hasContent(s.draft, s.tags) ? s : null
  } catch {
    return null
  }
}

/** Keeps the draft (or forgets it: null, or nothing typed). Never throws: the form works without it. */
export function saveDraft(d: SavedDraft | null): void {
  try {
    if (d && hasContent(d.draft, d.tags)) localStorage.setItem(KEY, JSON.stringify(d))
    else localStorage.removeItem(KEY)
  } catch {
    // storage full or blocked
  }
}
