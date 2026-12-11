/** Spanish long date, e.g. "jueves, 11 de diciembre". Spain-style, week starts Monday. */
export function spanishLongDate(d = new Date()): string {
  return capFirst(new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(d))
}

/** Spanish style: only the first letter is capitalised ("Diciembre de 2026"). */
export function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function greeting(d = new Date()): string {
  const h = d.getHours()
  if (h < 12) return 'Buenos días'
  if (h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

/** The days to show in a Monday-first month grid (includes leading/trailing days). */
export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7 // Monday = 0
  const start = new Date(year, month, 1 - offset)
  const last = new Date(year, month + 1, 0)
  const total = Math.ceil((offset + last.getDate()) / 7) * 7
  return Array.from({ length: total }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
