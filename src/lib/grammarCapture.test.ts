import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { deleteSheet, MINE, restoreSheet, sheetFromText } from './grammarCapture'
import { PHRASES } from './phrases'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('grammar from a photo', () => {
  it('makes a sheet: first line the title, the rest paragraphs, after the other sheets', async () => {
    await db.grammarSheets.add({ id: 's1', order: 7, title: 'Ser y estar', blocks: [], tags: [] })
    const s = await sheetFromText('Pretérito perfecto\nhe, has, ha + participio\nHoy he comido paella.', 'From a photo')
    expect(s.title).toBe('Pretérito perfecto')
    expect(s.order).toBe(8)
    expect(s.tags).toEqual([MINE])
    expect(s.blocks).toEqual([
      { t: 'p', text: 'he, has, ha + participio' },
      { t: 'p', text: 'Hoy he comido paella.' },
    ])
  })

  it('deletes a sheet (remembered for the other device) and Undo brings it back', async () => {
    const s = await sheetFromText('Los artículos\nel, la, los, las', 'From a photo')
    const gone = await deleteSheet(s.id)
    expect(await db.grammarSheets.get(s.id)).toBeUndefined()
    expect(await db.deletions.count()).toBe(1)
    await restoreSheet(gone!)
    expect(await db.grammarSheets.get(s.id)).toBeDefined()
    expect(await db.deletions.count()).toBe(0)
  })
})

describe('useful phrases', () => {
  it('every phrase has Spanish, Bulgarian and English, and none repeats', () => {
    const all = PHRASES.flatMap((g) => g.phrases)
    expect(all.length).toBeGreaterThan(60)
    for (const p of all) {
      expect(p.es && p.bg && p.en).toBeTruthy()
      expect(p.bg).toMatch(/\p{Script=Cyrillic}/u)
    }
    expect(new Set(all.map((p) => p.es)).size).toBe(all.length)
  })
})
