import { describe, expect, it } from 'vitest'
import { conjugate } from './conjugate'
import type { Entry } from './db'
import { CHOICE, TRANSLATE, VERBS } from './exerciseBank'
import {
  buildQuestions,
  checkSentence,
  checkVerb,
  fillGap,
  matchPairs,
  nounPool,
  nounQuestion,
  topicScores,
  type Question,
} from './exercises'
import { hasCyrillic } from './text'

const noun = (spanish: string, gender: Entry['gender'], extra: Partial<Entry> = {}) =>
  ({ id: spanish, spanish, type: 'noun', gender, bg: `bg-${spanish}`, en: `en-${spanish}`, archived: false, tags: [], ...extra }) as Entry

/** A fixed sequence so tests are repeatable. */
function seeded(seed = 1) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('exercise bank', () => {
  it('has well-formed choice items', () => {
    for (const i of CHOICE) {
      expect(i.text.split('___').length, i.text).toBe(2)
      expect(i.options, i.text).toContain(i.answer)
      expect(new Set(i.options).size, i.text).toBe(i.options.length)
      expect(hasCyrillic(i.text + i.options.join('')), i.text).toBe(false)
      expect(i.bg && i.en && i.why, i.text).toBeTruthy()
    }
    expect(CHOICE.length).toBeGreaterThan(100)
  })

  it('every verb item conjugates (answers come from the engine)', () => {
    const answers = VERBS.map((i) => [i.verb, conjugate(i.verb)?.forms[i.person]])
    for (const [verb, form] of answers) expect(form, verb).toBeTruthy()
    expect(Object.fromEntries(answers.slice(0, 6))).toEqual({
      vivir: 'vivimos',
      hablar: 'hablas',
      trabajar: 'trabajan',
      comer: 'coméis',
      levantarse: 'me levanto',
      llamarse: 'te llamas',
    })
    const byVerb = Object.fromEntries(answers)
    expect([byVerb.conocer, byVerb.salir, byVerb.oír, byVerb.conducir, byVerb.pedir, byVerb.acostarse]).toEqual([
      'conozco',
      'salgo',
      'oigo',
      'conduzco',
      'pido',
      'nos acostamos',
    ])
    for (const i of VERBS) expect(i.text.split('___').length, i.text).toBe(2)
  })

  it('translation items have Spanish answers without Cyrillic look-alikes', () => {
    for (const i of TRANSLATE) {
      expect(i.es.length).toBeGreaterThan(0)
      for (const a of i.es) expect(hasCyrillic(a), a).toBe(false)
      expect(hasCyrillic(i.bg)).toBe(true)
    }
  })
})

describe('questions', () => {
  it('fills the gap, also with nothing', () => {
    expect(fillGap('Voy ___ cine.', 'al')).toBe('Voy al cine.')
    expect(fillGap('Soy ___ profesora.', '—')).toBe('Soy profesora.')
    expect(fillGap('___ agua está fría.', 'El')).toBe('El agua está fría.')
  })

  it('builds rounds of each kind', () => {
    const entries = [noun('casa', 'f'), noun('perro', 'm'), noun('agua', 'f'), noun('padres', 'm', { article: 'los' })]
    const rand = seeded(3)
    expect(buildQuestions('choice', { rand })).toHaveLength(10)
    expect(buildQuestions('choice', { rand, topics: ['al-del'] }).every((q) => q.topic === 'al-del')).toBe(true)
    expect(buildQuestions('verbs', { rand })).toHaveLength(10)
    expect(buildQuestions('translate', { rand })).toHaveLength(8)
    expect(buildQuestions('nouns', { rand, entries })).toHaveLength(4)
    const mixed = buildQuestions('mixed', { rand, entries })
    expect(mixed).toHaveLength(12)
    const kinds = mixed.reduce<Record<string, number>>((m, q) => ((m[q.kind] = (m[q.kind] ?? 0) + 1), m), {})
    expect(kinds).toEqual({ choice: 7, verb: 3, translate: 2 })
    // Without notebook nouns, the mixed round uses one more grammar topic instead.
    expect(buildQuestions('mixed', { rand }).filter((q) => q.kind === 'choice')).toHaveLength(7)
  })

  it('asks el / la about the learner’s own nouns, el agua included', () => {
    const pool = nounPool([
      noun('casa', 'f'),
      noun('médico', 'm', { feminine: 'médica' }),
      noun('estudiante', 'mf'),
      noun('padres', 'm', { article: 'los' }),
      noun('compañero de trabajo', 'm'),
      noun('día', 'm'),
    ])
    expect(pool.map((e) => e.spanish)).toEqual(['casa', 'padres', 'día'])
    const q = (e: Entry, r: number) => nounQuestion(e, () => r) as Extract<Question, { kind: 'choice' }>
    expect(q(noun('casa', 'f'), 0.1)).toMatchObject({ text: '___ casa', answer: 'la', options: ['el', 'la'] })
    expect(q(noun('casa', 'f'), 0.9)).toMatchObject({ answer: 'una', options: ['un', 'una'] })
    expect(q(noun('agua', 'f'), 0.1)).toMatchObject({ answer: 'el' })
    expect(q(noun('agua', 'f'), 0.1).why).toContain('stressed a-')
    expect(q(noun('día', 'm'), 0.1).why).toBe('día is masculine, even with -a.')
    expect(q(noun('padres', 'm', { article: 'los' }), 0.1)).toMatchObject({ answer: 'los', options: ['los', 'las'] })
  })
})

describe('checking answers', () => {
  it('checks verbs in a gap', () => {
    expect(checkVerb('vivimos', 'vivimos').verdict).toBe('correct')
    expect(checkVerb('Nosotros vivimos', 'vivimos').verdict).toBe('correct')
    expect(checkVerb('comeis', 'coméis')).toEqual({ verdict: 'accent', note: 'Mind the accent: coméis' })
    expect(checkVerb('levanto', 'me levanto').verdict).toBe('almost')
    expect(checkVerb('vivemos', 'vivimos').verdict).toBe('wrong')
    expect(checkVerb('сomemos', 'comemos')).toMatchObject({ verdict: 'correct', note: expect.stringContaining('keyboard') })
  })

  it('checks whole sentences kindly', () => {
    expect(checkSentence('soy de bulgaria', ['Soy de Bulgaria.']).verdict).toBe('correct')
    expect(checkSentence('Yo soy de Bulgaria', ['Soy de Bulgaria.']).verdict).toBe('correct')
    expect(checkSentence('Tu tienes coche?', ['¿Tienes coche?', '¿Tienes un coche?']).verdict).toBe('correct')
    expect(checkSentence('Hablo espanol e ingles', ['Hablo español e inglés.'])).toMatchObject({ verdict: 'accent' })
    expect(checkSentence('Me levato a las siete', ['Me levanto a las siete.'])).toMatchObject({ verdict: 'almost' })
    expect(checkSentence('Hablo español y inglés', ['Hablo español e inglés.'])).toMatchObject({ verdict: 'almost' })
    expect(checkSentence('Voy a el cine', ['Voy al cine.'])).toMatchObject({ verdict: 'wrong', best: 'Voy al cine.' })
    expect(checkSentence('Hace frio hoy', ['Hoy hace frío.', 'Hace frío hoy.'])).toMatchObject({ verdict: 'accent', best: 'Hace frío hoy.' })
    expect(checkSentence('', ['Hoy es lunes.']).verdict).toBe('wrong')
    expect(checkSentence('Тengo un сoche', ['Tengo un coche.']).verdict).toBe('correct')
  })

  it('scores per topic', () => {
    const [a, b] = buildQuestions('verbs', { rand: seeded(5) })
    expect(topicScores([{ q: a, right: true }, { q: b, right: false }])).toEqual([{ topic: 'verbs', right: 1, total: 2 }])
  })
})

describe('match the pairs', () => {
  it('never shows two look-alike cards on one side', () => {
    const entries = [
      noun('casa', 'f', { bg: 'къща' }),
      noun('hogar', 'm', { bg: 'къща' }),
      noun('perro', 'm', { bg: 'куче' }),
      noun('gato', 'm', { bg: undefined, en: 'cat' }),
      noun('mesa', 'f', { bg: 'маса', archived: true }),
    ]
    const pairs = matchPairs(entries, 'bg', 5, seeded(2))
    expect(pairs).toHaveLength(3)
    expect(new Set(pairs.map((p) => p.tr)).size).toBe(3)
    expect(pairs.find((p) => p.id === 'gato')?.tr).toBe('cat')
    expect(pairs.find((p) => p.id === 'perro')?.es).toBe('el perro')
  })
})
