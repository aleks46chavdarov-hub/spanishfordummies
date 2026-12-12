import { describe, expect, it } from 'vitest'
import { checkSpanish, checkTranslation, distance, translationVariants } from './answer'

const casa = { spanish: 'casa', type: 'noun' as const, gender: 'f' as const }
const medico = { spanish: 'médico', feminine: 'médica', type: 'noun' as const, gender: 'm' as const }

describe('checkSpanish', () => {
  it('forgives look-alike letters from the Bulgarian keyboard, with a note', () => {
    expect(checkSpanish('lа саsа', casa)).toMatchObject({ verdict: 'correct', note: expect.stringContaining('Bulgarian keyboard') })
    expect(checkSpanish('мédiсо', medico).verdict).toBe('correct')
  })
  it('accepts the word with or without the right article', () => {
    expect(checkSpanish('casa', casa).verdict).toBe('correct')
    expect(checkSpanish('La casa', casa).verdict).toBe('correct')
    expect(checkSpanish('una casa', casa).verdict).toBe('correct')
  })
  it('knows el agua (feminine, but el before a stressed a-)', () => {
    const agua = { spanish: 'agua', type: 'noun' as const, gender: 'f' as const }
    expect(checkSpanish('el agua', agua).verdict).toBe('correct')
    const r = checkSpanish('la agua', agua)
    expect(r.verdict).toBe('almost')
    expect(r.note).toContain('el agua')
  })
  it('flags a wrong article as almost', () => {
    const r = checkSpanish('el casa', casa)
    expect(r.verdict).toBe('almost')
    expect(r.note).toContain('la casa')
  })
  it('accepts missing accents but says so', () => {
    const r = checkSpanish('medico', medico)
    expect(r.verdict).toBe('accent')
    expect(r.note).toContain('médico')
  })
  it('accepts either gendered form, or both', () => {
    expect(checkSpanish('la médica', medico).verdict).toBe('correct')
    expect(checkSpanish('médico/médica', medico).verdict).toBe('correct')
  })
  it('forgives one typo as almost, rejects wrong words', () => {
    expect(checkSpanish('trabjar', { spanish: 'trabajar', type: 'verb' }).verdict).toBe('almost')
    expect(checkSpanish('comer', { spanish: 'beber', type: 'verb' }).verdict).toBe('wrong')
    expect(checkSpanish('', casa).verdict).toBe('wrong')
  })
  it('handles phrases with punctuation and leading articles', () => {
    expect(checkSpanish('hasta luego', { spanish: '¡Hasta luego!', type: 'phrase' }).verdict).toBe('correct')
    expect(checkSpanish('la semana que viene', { spanish: 'la semana que viene', type: 'expression' }).verdict).toBe('correct')
    expect(checkSpanish('que tal', { spanish: '¿Qué tal?', type: 'phrase' }).verdict).toBe('accent')
  })
})

describe('checkTranslation', () => {
  it('accepts any of several meanings', () => {
    expect(checkTranslation('гледам', 'виждам; гледам', 'bg').verdict).toBe('correct')
    expect(checkTranslation('сервитьорка', 'сервитьор / сервитьорка', 'bg').verdict).toBe('correct')
    expect(checkTranslation('order', 'to ask for; to order', 'en').verdict).toBe('correct')
    expect(checkTranslation('to order', 'to ask for; to order', 'en').verdict).toBe('correct')
  })
  it('ignores parenthesised extras and punctuation', () => {
    expect(checkTranslation('ставам', 'ставам (от леглото)', 'bg').verdict).toBe('correct')
    expect(checkTranslation('довиждане', 'Довиждане! (до после)', 'bg').verdict).toBe('correct')
  })
  it('keeps Bulgarian й distinct and forgives small typos', () => {
    expect(translationVariants('чай', 'bg')).toContain('чай')
    expect(checkTranslation('семейстов', 'семейство', 'bg').verdict).toBe('almost')
    expect(checkTranslation('майка', 'баща', 'bg').verdict).toBe('wrong')
  })
  it('computes edit distance', () => {
    expect(distance('casa', 'cosa')).toBe(1)
    expect(distance('', 'abc')).toBe(3)
  })
})
