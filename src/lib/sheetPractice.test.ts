import { describe, expect, it } from 'vitest'
import { practiceFor } from './sheetPractice'

const first = (title: string, subtitle?: string) => practiceFor({ title, subtitle })[0]?.to

describe('practice links for grammar sheets', () => {
  it('finds the matching exercises from the title', () => {
    expect(first('Ser y estar')).toContain('topics=ser-estar')
    expect(first('Има или имам? Hay / tener')).toContain('topics=hay')
    expect(first('Предлозите en, de, a')).toContain('topics=prepositions,al-del,y-o')
    expect(first('Глаголи в сегашно време')).toBe('/practice/verbs')
    expect(first('Колко е часът?')).toBe('/practice/numbers?mode=time')
    expect(first('Числата до хиляда')).toBe('/practice/numbers')
    expect(first('Определителен член', 'el / la')).toContain('topics=articles,demonstratives')
    expect(first('Сезоните и времето')).toContain('topics=weather,tambien')
    expect(practiceFor({ title: 'Бележки от урока' })).toEqual([])
  })
})
