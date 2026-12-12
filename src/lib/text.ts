/**
 * Fold text for accent-insensitive search and comparison.
 * - Latin letters lose their accents (mañana → manana, qué → que).
 * - Cyrillic is left intact, so Bulgarian й stays й and isn't turned into и.
 * - Lower-cased, trimmed, inner whitespace collapsed.
 * Stored text always keeps its accents. Use this only for comparing.
 */
export function fold(input: string): string {
  return input
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when `a` and `b` differ only in accents/case (e.g. "esta" vs "está"). */
export function sameIgnoringAccents(a: string, b: string): boolean {
  return fold(a) === fold(b)
}

/** True when the text contains any Cyrillic letter. */
export function hasCyrillic(s: string): boolean {
  return /\p{Script=Cyrillic}/u.test(s)
}

// Cyrillic letters that look exactly like Latin ones (easy to type by accident on a Bulgarian keyboard).
const lookalikes: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', с: 'c', р: 'p', х: 'x', у: 'y', к: 'k', м: 'm', т: 't', н: 'h', в: 'b', і: 'i',
  А: 'A', Е: 'E', О: 'O', С: 'C', Р: 'P', Х: 'X', У: 'Y', К: 'K', М: 'M', Т: 'T', Н: 'H', В: 'B', І: 'I',
}

/**
 * Replace Cyrillic look-alike letters with their Latin twins.
 * Returns null when real Cyrillic letters remain (the text is probably Bulgarian, not a typo).
 */
export function fixLookalikes(s: string): string | null {
  const fixed = s.replace(/\p{Script=Cyrillic}/gu, (ch) => lookalikes[ch] ?? ch)
  return hasCyrillic(fixed) ? null : fixed
}

export const KEYBOARD_NOTE = 'Some letters came from the Bulgarian keyboard: switch to Spanish.'

/**
 * Checks a Spanish answer typed partly with Bulgarian look-alike letters ("саsа") as if it was typed in Latin
 * letters, and adds a note about the keyboard. Anything else is checked as typed.
 */
export function forgiveKeyboard<T extends { note?: string }>(input: string, check: (s: string) => T): T {
  const latin = hasCyrillic(input) ? fixLookalikes(input) : null
  if (!latin) return check(input)
  const r = check(latin)
  return { ...r, note: r.note ? `${r.note} ${KEYBOARD_NOTE}` : KEYBOARD_NOTE }
}

/** Collapse whitespace and trim; returns undefined for empty strings. */
export function tidy(s: string | undefined): string | undefined {
  const t = s?.replace(/\s+/g, ' ').trim()
  return t ? t : undefined
}
