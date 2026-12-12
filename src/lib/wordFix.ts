/**
 * One-time repair (database version 3) for words saved before the app worked out word details by itself.
 * The old Add form saved every word as a noun unless you changed it ("escuchar" became a noun), and pasted
 * words without an article were saved as "other". Only details the app is sure about are changed;
 * translations, examples, notes and review progress are never touched. Imported words (the starter pack) are left alone.
 */
import { autoDetails } from './autoDetails'
import type { Entry } from './db'
import { fold } from './text'

/** Repairs one word in place. Returns true when something changed. */
export function fixWordDetails(e: Entry): boolean {
  if (e.source === 'import' || e.archived) return false

  if (e.type === 'noun' && !e.gender && !e.article) {
    const a = autoDetails(e.spanish)
    if (a.spanish !== e.spanish && a.type === 'noun') {
      // "la casa" typed into the Spanish field: keep the article as the gender instead.
      e.spanish = a.spanish
      e.spanishFolded = fold(a.spanish)
      if (a.genderSure) e.gender = a.gender
      if (a.article) e.article = a.article
      if (a.feminine && !e.feminine) e.feminine = a.feminine
      return true
    }
    if (a.spanish !== e.spanish && a.type === 'adjective' && a.feminine) {
      // "español/a"
      e.spanish = a.spanish
      e.spanishFolded = fold(a.spanish)
      e.type = 'adjective'
      e.feminine = e.feminine || a.feminine
      return true
    }
    if (a.typeSure && a.type !== 'noun') {
      e.type = a.type
      if (a.type !== 'adjective') delete e.feminine
      return true
    }
    if (a.type === 'noun' && a.genderSure && a.gender) {
      e.gender = a.gender
      return true
    }
    return false
  }

  if (e.type === 'other') {
    const a = autoDetails(e.spanish)
    if (a.spanish !== e.spanish || !a.typeSure || a.type === 'other') return false
    e.type = a.type
    if (a.type === 'noun' && a.genderSure) e.gender = a.gender
    return true
  }
  return false
}
