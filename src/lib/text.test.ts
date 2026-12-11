import { describe, expect, it } from 'vitest'
import { fixLookalikes, fold, hasCyrillic, sameIgnoringAccents } from './text'

describe('fold', () => {
  it('removes Spanish accents and tilde', () => {
    expect(fold('Mañana')).toBe('manana')
    expect(fold('¿Qué tal?')).toBe('¿que tal?')
    expect(fold('pingüino')).toBe('pinguino')
  })

  it('keeps Bulgarian letters intact', () => {
    expect(fold('Йога')).toBe('йога')
    expect(fold('къща')).toBe('къща')
  })

  it('collapses whitespace', () => {
    expect(fold('  la   casa ')).toBe('la casa')
  })
})

describe('sameIgnoringAccents', () => {
  it('matches words that differ only by accents', () => {
    expect(sameIgnoringAccents('esta', 'está')).toBe(true)
    expect(sameIgnoringAccents('casa', 'cosa')).toBe(false)
  })
})

describe('Cyrillic guard', () => {
  it('detects Cyrillic letters', () => {
    expect(hasCyrillic('trabajo de ocho а tres')).toBe(true) // the "а" is Cyrillic
    expect(hasCyrillic('trabajo de ocho a tres')).toBe(false)
  })

  it('fixes look-alike letters', () => {
    expect(fixLookalikes('ocho а tres')).toBe('ocho a tres')
    expect(fixLookalikes('сasа')).toBe('casa')
  })

  it('refuses to "fix" real Bulgarian words', () => {
    expect(fixLookalikes('къща')).toBeNull()
  })
})
