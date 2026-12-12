import { describe, expect, it } from 'vitest'
import { checkNumberDigits, checkNumberWords, checkTime, formatNumber, numberToSpanish, timeToSpanish } from './numbers'

describe('numberToSpanish', () => {
  const cases: [number, string][] = [
    [0, 'cero'], [1, 'uno'], [15, 'quince'], [16, 'dieciséis'], [21, 'veintiuno'], [22, 'veintidós'], [23, 'veintitrés'],
    [26, 'veintiséis'], [30, 'treinta'], [31, 'treinta y uno'], [45, 'cuarenta y cinco'], [80, 'ochenta'], [99, 'noventa y nueve'],
    [100, 'cien'], [101, 'ciento uno'], [107, 'ciento siete'], [115, 'ciento quince'], [200, 'doscientos'], [500, 'quinientos'],
    [555, 'quinientos cincuenta y cinco'], [700, 'setecientos'], [900, 'novecientos'], [999, 'novecientos noventa y nueve'],
    [1000, 'mil'], [1001, 'mil uno'], [1100, 'mil cien'], [1984, 'mil novecientos ochenta y cuatro'], [2000, 'dos mil'],
    [2026, 'dos mil veintiséis'], [10000, 'diez mil'], [11500, 'once mil quinientos'], [12000, 'doce mil'],
    [21000, 'veintiún mil'], [31000, 'treinta y un mil'], [100000, 'cien mil'], [101000, 'ciento un mil'],
  ]
  for (const [n, w] of cases) it(`${n}`, () => expect(numberToSpanish(n)).toBe(w))
})

describe('checking numbers', () => {
  it('words', () => {
    expect(checkNumberWords('Dieciséis', 16).verdict).toBe('correct')
    expect(checkNumberWords('dieciseis', 16).verdict).toBe('accent')
    expect(checkNumberWords('diez y seis', 16).verdict).toBe('note')
    expect(checkNumberWords('ciento y siete', 107).verdict).toBe('wrong')
    expect(checkNumberWords('cien siete', 107).verdict).toBe('wrong')
    expect(checkNumberWords('сuаtro', 4)).toMatchObject({ verdict: 'correct', note: expect.stringContaining('keyboard') })
  })
  it('digits', () => {
    expect(checkNumberDigits('12.000', 12000).verdict).toBe('correct')
    expect(checkNumberDigits('12 000', 12000).verdict).toBe('correct')
    expect(checkNumberDigits('1200', 12000).verdict).toBe('wrong')
  })
  it('formats like Spain', () => {
    expect(formatNumber(4312)).toBe('4312')
    expect(formatNumber(12000)).toBe('12 000')
  })
})

describe('time', () => {
  it('says the time the Spanish way', () => {
    expect(timeToSpanish(1, 0).text).toBe('Es la una')
    expect(timeToSpanish(13, 15).text).toBe('Es la una y cuarto')
    expect(timeToSpanish(16, 30).text).toBe('Son las cuatro y media')
    expect(timeToSpanish(16, 45).text).toBe('Son las cinco menos cuarto')
    expect(timeToSpanish(12, 45).text).toBe('Es la una menos cuarto')
    expect(timeToSpanish(0, 0).text).toBe('Son las doce')
    expect(timeToSpanish(9, 35).text).toBe('Son las diez menos veinticinco')
    expect(timeToSpanish(12, 0).dayPart).toBe('del mediodía')
  })
  it('checks answers generously but honestly', () => {
    expect(checkTime('Son las cinco menos cuarto', 16, 45).verdict).toBe('correct')
    expect(checkTime('las cinco menos cuarto de la tarde', 16, 45).verdict).toBe('correct')
    expect(checkTime('son las doce del mediodia', 12, 0).verdict).toBe('correct')
    expect(checkTime('son las dos y cuarto', 14, 15).verdict).toBe('correct')
    expect(checkTime('son las diez menos veinticinco', 9, 35).verdict).toBe('correct')
    expect(checkTime('son las diez menos veintecinco', 9, 35).verdict).toBe('wrong')
    expect(checkTime('Son las doce en punto', 0, 0).verdict).toBe('correct')
    expect(checkTime('son las cuatro y treinta', 16, 30).verdict).toBe('note')
    expect(checkTime('son la una', 1, 0).verdict).toBe('almost')
    expect(checkTime('Son las cuatro menos cuarto', 16, 45).verdict).toBe('wrong')
    expect(checkTime('es las cinco menos cuarto', 16, 45).verdict).toBe('almost')
  })
})
