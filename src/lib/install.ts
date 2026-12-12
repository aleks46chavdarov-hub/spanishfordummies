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
