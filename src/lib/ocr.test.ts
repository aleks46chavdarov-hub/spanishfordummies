import { describe, expect, it } from 'vitest'
import { cleanOcrText, fixBulgarianWords } from './ocr'

describe('cleanOcrText', () => {
  it('keeps one word per line and drops noise', () => {
    const raw = '  la casa  -  къща \n\n|\n• el perro - куче\n— a\n¿Qué tal? - Как си?\r\n'
    expect(cleanOcrText(raw)).toBe('la casa - къща\nel perro - куче\n¿Qué tal? - Как си?')
  })

  it('keeps Spanish punctuation and accents at the start of a line', () => {
    expect(cleanOcrText('¡Hola!\n¿Dónde?\nañadir')).toBe('¡Hola!\n¿Dónde?\nañadir')
  })

  it('returns an empty string when nothing readable is left', () => {
    expect(cleanOcrText(' \n.\n- |\n')).toBe('')
  })
})

describe('fixBulgarianWords', () => {
  it('turns Latin look-alikes back into Bulgarian in the Bulgarian part', () => {
    expect(fixBulgarianWords('¿Qué tal? - Как cu?')).toBe('¿Qué tal? - Как си?')
    expect(fixBulgarianWords('el perro - кyче')).toBe('el perro - куче')
    expect(fixBulgarianWords('al mediodía - no обед')).toBe('al mediodía - по обед')
    expect(fixBulgarianWords('por - за, no')).toBe('por - за, no') // half and half: can't tell, leave it
  })

  it('leaves the Spanish part and Spanish words in brackets alone', () => {
    expect(fixBulgarianWords('la casa - къща')).toBe('la casa - къща')
    expect(fixBulgarianWords('una - една (una)')).toBe('una - една (una)')
    expect(fixBulgarianWords('Как си? (tú)')).toBe('Как си? (tú)')
    expect(fixBulgarianWords('la cosa - нещо')).toBe('la cosa - нещо')
  })
})
