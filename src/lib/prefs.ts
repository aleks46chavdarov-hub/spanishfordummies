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
