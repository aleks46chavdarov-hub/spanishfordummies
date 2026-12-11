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
