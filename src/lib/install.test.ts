import { describe, expect, it } from 'vitest'
import { inIosBrowser } from './install'

const nav = (userAgent: string, extra: object = {}) => ({ userAgent, maxTouchPoints: 5, ...extra }) as unknown as Navigator
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'

describe('inIosBrowser', () => {
  it('is true in iPhone Safari, false in the Home Screen app', () => {
    expect(inIosBrowser(nav(IPHONE, { standalone: false }), false)).toBe(true)
    expect(inIosBrowser(nav(IPHONE, { standalone: true }), false)).toBe(false)
    expect(inIosBrowser(nav(IPHONE), true)).toBe(false)
  })
  it('is false on a computer', () => {
    expect(inIosBrowser(nav('Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0', { maxTouchPoints: 0 }), false)).toBe(false)
    expect(inIosBrowser(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', { maxTouchPoints: 0 }), false)).toBe(false)
  })
  it('recognises an iPad that says it is a Mac', () => {
    expect(inIosBrowser(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15'), false)).toBe(true)
  })
})
