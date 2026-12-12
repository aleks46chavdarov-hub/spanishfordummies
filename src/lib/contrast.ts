/** Relative luminance of #rrggbb: 0 black … 1 white. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** Below this, white text reads better than black. */
export const dark = (hex: string) => luminance(hex) < 0.179

const INK = '#1f2a44'

/** The author's colour, made just dark enough (or light enough, on a dark background) to read easily: WCAG AA, 4.5:1. */
export function readable(color: string, behind: string): string {
  if (contrast(color, behind) >= 4.5) return color
  const to = dark(behind) ? 255 : 0
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  for (let step = 1; step < 10; step++) {
    const mixed = `#${rgb.map((c) => Math.round(c + ((to - c) * step) / 10).toString(16).padStart(2, '0')).join('')}`
    if (contrast(mixed, behind) >= 4.5) return mixed
  }
  return to ? '#ffffff' : INK
}
