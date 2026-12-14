import { describe, expect, it } from 'vitest'
import type { DocxDocument } from './docx'
import { markedInDocx, markedItems, markOf, pixelMark } from './marked'

const doc = (blocks: DocxDocument['blocks']) => ({ blocks }) as unknown as DocxDocument

describe('marks', () => {
  it('knows red and yellow, not black, blue or grey', () => {
    expect(markOf('#ff0000')).toBe('red')
    expect(markOf('#C00000')).toBe('red')
    expect(markOf('#ffff00')).toBe('yellow')
    expect(markOf('#FFC000')).toBe('yellow')
    expect(markOf('#000000')).toBeUndefined()
    expect(markOf('#1f4e79')).toBeUndefined()
    expect(markOf('#808080')).toBeUndefined()
    expect(markOf('#00b050')).toBeUndefined()
    expect(markOf(undefined)).toBeUndefined()
  })

  it('keeps a marked pair whole, otherwise only the marked words', () => {
    expect(markedItems([{ text: 'la casa', marked: true }, { text: ' - къща', marked: false }])).toEqual(['la casa - къща'])
    expect(
      markedItems([
        { text: 'Mi ', marked: false },
        { text: 'hermana', marked: true },
        { text: ' es muy ', marked: false },
        { text: 'simpática', marked: true },
        { text: '.', marked: false },
      ]),
    ).toEqual(['hermana', 'simpática'])
    expect(markedItems([{ text: 'por', marked: true }, { text: ' ', marked: false }, { text: 'favor', marked: true }])).toEqual(['por favor'])
    expect(markedItems([{ text: 'nothing marked', marked: false }])).toEqual([])
  })

  it('finds marked words in a Word file: text colour, highlight, tables', () => {
    const found = markedInDocx(
      doc([
        { t: 'p', inlines: [{ text: 'Vocabulario', b: true }] },
        { t: 'p', inlines: [{ text: 'Hoy ' }, { text: 'madrugo', color: '#ff0000' }, { text: ' mucho.' }] },
        { t: 'p', inlines: [{ text: 'el abuelo', bg: '#ffff00' }, { text: ' – дядо' }, { br: true }, { text: 'el tío – чичо' }] },
        {
          t: 'table',
          rows: [
            { cells: [{ blocks: [{ t: 'p', inlines: [{ text: 'la prima', color: '#c00000' }] }] }, { blocks: [{ t: 'p', inlines: [{ text: 'братовчедка' }] }] }] },
            { cells: [{ blocks: [{ t: 'p', inlines: [{ text: 'el primo' }] }] }, { blocks: [{ t: 'p', inlines: [{ text: 'братовчед' }] }] }] },
          ],
        },
        { t: 'p', inlines: [{ text: 'madrugo', color: '#ff0000' }] },
      ] as unknown as DocxDocument['blocks']),
    )
    expect(found).toEqual(['madrugo', 'el abuelo – дядо', 'la prima | братовчедка'])
  })

  it('sees yellow highlighter and red ink in a photo, not black ink on white', () => {
    const px = (rgb: number[], count: number) => Array.from({ length: count }, () => [...rgb, 255]).flat()
    const box = (...parts: number[][]) => new Uint8ClampedArray(parts.flat())
    expect(pixelMark(box(px([250, 230, 80], 70), px([30, 30, 30], 30)))).toBe('yellow')
    expect(pixelMark(box(px([250, 250, 250], 75), px([200, 30, 40], 25)))).toBe('red')
    expect(pixelMark(box(px([250, 250, 250], 75), px([20, 20, 20], 25)))).toBeUndefined()
    expect(pixelMark(box(px([250, 250, 250], 75), px([30, 40, 160], 25)))).toBeUndefined()
  })
})
