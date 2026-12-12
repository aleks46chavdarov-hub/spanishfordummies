import sentences from '../assets/examples/es-en.json'
import { describe, expect, it } from 'vitest'
import { indexExamples, pickExamples } from './examples'
import { exampleQuery } from './grammar'

const tiny = indexExamples([
  ['Vivo en Madrid.', 'I live in Madrid.'],
  ['Las casas son grandes.', 'The houses are big.'],
  ['Mi casa es tu casa.', 'My house is your house.'],
  ['Tengo hambre.', "I'm hungry."],
  ['Tengo un perro.', 'I have a dog.'],
  ['¿Qué tal estás?', 'How are you?'],
  ['¿Qué hora es?', 'What time is it?'],
])

describe('pickExamples', () => {
  it('finds a word in any of its forms, its own form first', () => {
    const q = exampleQuery({ spanish: 'casa', type: 'noun' })
    expect(pickExamples(tiny, q).map((e) => e.es)).toEqual(['Mi casa es tu casa.', 'Las casas son grandes.'])
  })

  it('finds conjugated verbs', () => {
    expect(pickExamples(tiny, exampleQuery({ spanish: 'vivir', type: 'verb' }))[0]).toEqual({ es: 'Vivo en Madrid.', en: 'I live in Madrid.' })
  })

  it('phrases need every word', () => {
    expect(pickExamples(tiny, exampleQuery({ spanish: 'tener hambre', type: 'expression' })).map((e) => e.es)).toEqual(['Tengo hambre.'])
    expect(pickExamples(tiny, exampleQuery({ spanish: '¿Qué tal?', type: 'phrase' })).map((e) => e.es)).toEqual(['¿Qué tal estás?'])
  })

  it('returns nothing for unknown words', () => {
    expect(pickExamples(tiny, exampleQuery({ spanish: 'ornitorrinco', type: 'noun' }))).toEqual([])
  })
})

describe('the bundled sentences', () => {
  const data = indexExamples(sentences as [string, string][])
  const cases: [string, Parameters<typeof exampleQuery>[0]['type']][] = [
    ['casa', 'noun'],
    ['escuchar', 'verb'],
    ['vivir', 'verb'],
    ['levantarse', 'verb'],
    ['agua', 'noun'],
    ['médico', 'noun'],
    ['bonito', 'adjective'],
    ['siempre', 'adverb'],
    ['tener hambre', 'expression'],
  ]
  for (const [spanish, type] of cases) {
    it(`have an example for ${spanish}`, () => {
      const ex = pickExamples(data, exampleQuery({ spanish, type }))
      expect(ex.length).toBeGreaterThan(0)
      expect(ex[0].es.split(' ').length).toBeLessThanOrEqual(8)
    })
  }

  it('are short and keep Spain Spanish', () => {
    expect(data.sentences.length).toBeGreaterThan(10_000)
    expect(data.index.has('computadora')).toBe(false)
    expect(data.index.has('ordenador')).toBe(true)
  })
})
