/**
 * True in Safari (or another browser) on an iPhone/iPad, as opposed to the app opened from the Home Screen.
 * There the notebook is a different one: iOS keeps the Home Screen app's data apart from Safari's.
 */
export function inIosBrowser(nav: Navigator = navigator, standaloneQuery = matchMedia('(display-mode: standalone)').matches): boolean {
  const ua = nav.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && nav.maxTouchPoints > 1)
  const standalone = standaloneQuery || (nav as Navigator & { standalone?: boolean }).standalone === true
  return ios && !standalone
}

/** A short name for this device, shown on the other device after a merge ("from your iPhone"). */
export function deviceName(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator): string {
  const ua = nav.userAgent
  if (/iPhone|iPod/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua) || (ua.includes('Macintosh') && nav.maxTouchPoints > 1)) return 'iPad'
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android phone' : 'Android tablet'
  if (ua.includes('Macintosh')) return 'Mac'
  if (ua.includes('Windows')) return 'Windows computer'
  return 'computer'
}

/** A phone or tablet, as opposed to a computer. */
export const isMobile = (nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator) => !/^(Mac|Windows computer|computer)$/.test(deviceName(nav))
