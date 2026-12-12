import { createContext, useContext } from 'react'

export interface SheetApi {
  /** The "+" menu: type a word, log a lesson, … */
  openMenu(): void
  /** Add a new word (optionally into a lesson), or edit an existing one. */
  openEntry(opts?: { entryId?: string; lessonId?: string }): void
  /** A word's page: gender, plural, forms, an example sentence… */
  openWord(entryId: string): void
  close(): void
}

export const SheetContext = createContext<SheetApi>({ openMenu() {}, openEntry() {}, openWord() {}, close() {} })

export function useSheet(): SheetApi {
  return useContext(SheetContext)
}
