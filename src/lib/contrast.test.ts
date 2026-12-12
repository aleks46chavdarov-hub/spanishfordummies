import { describe, expect, it } from 'vitest'
import { contrast, dark, readable } from './contrast'

describe('readable colours', () => {
  it('keeps a colour that already reads well', () => {
    expect(readable('#1f2a44', '#f3ead8')).toBe('#1f2a44')
    expect(readable('#c00000', '#f3ead8')).toBe('#c00000')
    expect(readable('#ffffff', '#4472c4')).toBe('#ffffff')
  })

  it('darkens a pale colour just enough, keeping its hue', () => {
    const orange = readable('#c55a11', '#f3ead8')
    expect(orange).not.toBe('#c55a11')
    expect(contrast(orange, '#f3ead8')).toBeGreaterThanOrEqual(4.5)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(orange.slice(i, i + 2), 16))
    expect(r > g && g > b).toBe(true) // still orange
    expect(r).toBeGreaterThan(120) // not turned black
    const yellow = readable('#ffff00', '#fffdf8')
    expect(contrast(yellow, '#fffdf8')).toBeGreaterThanOrEqual(4.5)
  })

  it('lightens text on a dark background', () => {
    expect(dark('#1f3864')).toBe(true)
    expect(dark('#d9e2f3')).toBe(false)
    const blue = readable('#2f5496', '#1f3864')
    expect(contrast(blue, '#1f3864')).toBeGreaterThanOrEqual(4.5)
  })
})
