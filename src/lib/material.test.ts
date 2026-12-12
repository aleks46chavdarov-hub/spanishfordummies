import { describe, expect, it } from 'vitest'
import type { GrammarSheet, Lesson, LessonFile } from './db'
import { searchMaterial, snippet } from './material'
import { practiceForText } from './sheetPractice'

const lesson = (id: string, title: string, notes: string, date: string): Lesson => ({ id, title, notes, date, photoIds: [], createdAt: 0 })
const file = (id: string, name: string, text: string, createdAt: number, lessonId?: string): LessonFile => ({
  id,
  name,
  text,
  createdAt,
  lessonId,
  type: 'text/plain',
  size: 1,
  blob: new Blob(),
  kind: 'text',
})
const sheet: GrammarSheet = {
  id: 's1',
  order: 1,
  title: 'Ser и estar',
  tags: [],
  blocks: [{ t: 'p', text: 'Ser: произход, професия.' }, { t: 'trap', items: ['Estoy cansado, не soy cansado.'] }],
}

describe('searching your material', () => {
  const data = {
    lessons: [lesson('l1', 'Lección 3 · La familia', 'Mi hermana es médica. Tengo dos hermanos.', '2026-12-01'), lesson('l2', 'Lección 4', 'Los números: mil, millón.', '2026-12-08')],
    sheets: [sheet],
    files: [file('f1', 'Familia.docx', 'El padre, la madre, los hermanos.', 5, 'l1'), file('f2', 'Números.txt', 'cien, ciento uno', 9)],
  }

  it('finds words with or without accents, titles first', () => {
    const hits = searchMaterial('numeros', data)
    expect(hits.map((h) => [h.kind, h.id])).toEqual([
      ['file', 'f2'], // in the title
      ['lesson', 'l2'], // in the notes
    ])
    expect(hits[1].snippet).toEqual({ before: 'Los ', match: 'números', after: ': mil, millón.' })
  })

  it('finds text inside files, notes and grammar sheets, also in Bulgarian', () => {
    expect(searchMaterial('hermanos', data).map((h) => h.id)).toEqual(['l1', 'f1']) // both in the text: newest first
    expect(searchMaterial('cansado', data).map((h) => h.id)).toEqual(['s1'])
    expect(searchMaterial('професия', data)[0].snippet?.match).toBe('професия')
    expect(searchMaterial('a', data)).toEqual([]) // too short
  })

  it('cuts a short piece of text around the match', () => {
    const long = `${'palabra '.repeat(30)}aquí está el verbo SER en medio ${'otra '.repeat(30)}`
    const s = snippet(long, 'ser')!
    expect(s.match).toBe('SER')
    expect(s.before.startsWith('…')).toBe(true)
    expect(s.after.endsWith('…')).toBe(true)
    expect(s.before.length).toBeLessThan(60)
  })
})

describe('what to practise for a lesson', () => {
  it('collects every matching practice, without repeats', () => {
    const links = practiceForText('Lección 5: ser y estar. Hay / tener. Los verbos regulares.')
    expect(links.map((l) => l.label)).toEqual(['Exercises: ser / estar', 'Exercises: hay / tener', 'Verb trainer', 'Verbs in context'])
    expect(practiceForText('La familia')).toEqual([])
  })
})
