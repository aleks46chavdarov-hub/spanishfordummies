import { describe, expect, it } from 'vitest'
import { analyseSpanish, feminineOf, parseList } from './parseList'

describe('parseList', () => {
  it('reads Spanish, Bulgarian and English with different separators', () => {
    const items = parseList(`la casa - къща - house
el perro | куче | dog
vivir: живея
1. hablar – говоря – to speak
• ¿Qué tal? = Как си?`)
    expect(items.map((i) => [i.spanish, i.bg, i.en, i.type, i.gender])).toEqual([
      ['casa', 'къща', 'house', 'noun', 'f'],
      ['perro', 'куче', 'dog', 'noun', 'm'],
      ['vivir', 'живея', undefined, 'verb', undefined],
      ['hablar', 'говоря', 'to speak', 'verb', undefined],
      ['¿Qué tal?', 'Как си?', undefined, 'phrase', undefined],
    ])
  })

  it('handles Bulgarian first, tabs, and skips Bulgarian-only headings', () => {
    const items = parseList('Лексика: семейство\nкъща\tla casa\n\nмайка — la madre')
    expect(items.map((i) => [i.spanish, i.bg])).toEqual([
      ['casa', 'къща'],
      ['madre', 'майка'],
    ])
  })

  it('skips numbered headings of a page, but not the word lección', () => {
    const items = parseList('Lección 5: la familia\nUnidad 2 - En casa\nУрок 3 – Семейството\nla lección - урок\nel padre - баща')
    expect(items.map((i) => i.spanish)).toEqual(['lección', 'padre'])
  })

  it('keeps el agua feminine, el árbol masculine', () => {
    expect(analyseSpanish('el agua')).toMatchObject({ spanish: 'agua', gender: 'f' })
    expect(analyseSpanish('el árbol')).toMatchObject({ spanish: 'árbol', gender: 'm' })
  })

  it('reads gender pairs and plural-only nouns', () => {
    expect(analyseSpanish('el médico/la médica')).toMatchObject({ spanish: 'médico', feminine: 'médica', gender: 'm', type: 'noun' })
    expect(analyseSpanish('el profesor/a')).toMatchObject({ spanish: 'profesor', feminine: 'profesora', type: 'noun' })
    expect(analyseSpanish('el/la estudiante')).toMatchObject({ spanish: 'estudiante', gender: 'mf' })
    expect(analyseSpanish('los padres')).toMatchObject({ spanish: 'padres', article: 'los' })
    expect(analyseSpanish('español/a')).toMatchObject({ spanish: 'español', feminine: 'española', type: 'adjective' })
    expect(analyseSpanish('alemán, -a')).toMatchObject({ feminine: 'alemana' })
    expect(analyseSpanish('simpático/simpática')).toMatchObject({ spanish: 'simpático', feminine: 'simpática' })
    expect(analyseSpanish('la semana que viene')).toEqual({ spanish: 'la semana que viene' })
    expect(feminineOf('inglés')).toBe('inglesa')
  })

  it('fixes Cyrillic look-alikes in the Spanish and drops repeats', () => {
    const items = parseList('cаsa - къща\ncasa - дом')
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ spanish: 'casa', fixed: true })
  })

  it('does not mistake nouns ending in -ar/-er for verbs', () => {
    const [mujer, lugar] = parseList('mujer - жена - woman\nlugar - място')
    expect(mujer.type).not.toBe('verb')
    expect(lugar.type).not.toBe('verb')
  })

  it('works out the kind of word and a certain gender without an article', () => {
    const items = parseList('escuchar - слушам\ncanción - песен\nmédico/a - лекар\nrápidamente - бързо\nhotel - хотел')
    expect(items.map((i) => [i.spanish, i.type, i.gender])).toEqual([
      ['escuchar', 'verb', undefined],
      ['canción', 'noun', 'f'],
      ['médico', 'noun', 'm'],
      ['rápidamente', 'adverb', undefined],
      // -l is only "usually masculine": left for the learner to confirm
      ['hotel', 'noun', undefined],
    ])
  })

  it('reads the ChatGPT bridge format', () => {
    const items = parseList('el médico/la médica | лекар / лекарка | doctor\nlevantarse | ставам | to get up')
    expect(items[0]).toMatchObject({ spanish: 'médico', feminine: 'médica', bg: 'лекар / лекарка', en: 'doctor' })
    expect(items[1]).toMatchObject({ spanish: 'levantarse', type: 'verb' })
  })
})
