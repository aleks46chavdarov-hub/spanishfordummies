import { useSyncExternalStore } from 'react'
import type { CourseLevel } from './progress'

export type Theme = 'system' | 'light' | 'dark'
export type StudyLang = 'en' | 'bg'
export type DirectionPref = 'from-es' | 'to-es' | 'mixed'
export type ReviewMode = 'flip' | 'type' | 'choice'

export interface Prefs {
  theme: Theme
  studyLang: StudyLang
  /** The first-run welcome tour has been seen. */
  welcomed: boolean
  /** Review: which way the cards go. */
  direction: DirectionPref
  /** Review: flip the card, type the answer, or multiple choice. */
  mode: ReviewMode
  /** Review: cards per session. */
  sessionSize: number
  /** Review: new cards introduced per day. */
  newPerDay: number
  /** Course level, first estimated from the owner's notes (A1, second half). */
  courseLevel: CourseLevel
  /** When the last backup was saved (0 = never). */
  lastBackupAt: number
  /** "Later" on the backup reminder hides it until then. */
  backupSnoozedUntil: number
  /** The Spanish voice chosen in Settings ('' = the best one on the device). */
  voice: string
  /** The "put it on your Home Screen" tip (iPhone Safari) was dismissed. */
  installHintHidden: boolean
  /** This device's id, written into the files it sends to the other device (made once). */
  deviceId: string
  /** Phone & computer: when this device last sent its notebook / got the other one (0 = never). */
  lastSentAt: number
  lastGotAt: number
  /** The device the last notebook came from ("iPhone") and when that device sent it. */
  lastGotFrom: string
  lastGotSentAt: number
  /** The "bring your phone's notebook here" tip on a computer's Today was dismissed. */
  syncHintHidden: boolean
}

const KEY = 'efd.prefs'
const defaults: Prefs = {
  theme: 'system',
  studyLang: 'bg',
  welcomed: false,
  direction: 'mixed',
  mode: 'flip',
  sessionSize: 20,
  newPerDay: 10,
  courseLevel: 'A1.2',
  lastBackupAt: 0,
  backupSnoozedUntil: 0,
  voice: '',
  installHintHidden: false,
  deviceId: '',
  lastSentAt: 0,
  lastGotAt: 0,
  lastGotFrom: '',
  lastGotSentAt: 0,
  syncHintHidden: false,
}
const listeners = new Set<() => void>()

function read(): Prefs {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

let current = read()

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme
}

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch }
  localStorage.setItem(KEY, JSON.stringify(current))
  if (patch.theme) applyTheme(patch.theme)
  listeners.forEach((l) => l())
}

/** The current preferences, outside React (e.g. for speech). */
export const getPrefs = (): Prefs => current

/** Small device-local preferences (theme, study language). Learning data lives in IndexedDB. */
export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
