import { describe, expect, it } from 'vitest'
import { autoDetails, splitArticle, withAutoDetails } from './autoDetails'
import { emptyDraft } from './entries'

describe('autoDetails', () => {
  it('reads the article typed with a noun', () => {
    expect(autoDetails('la casa')).toMatchObject({ spanish: 'casa', type: 'noun', gender: 'f', genderSure: true })
    expect(autoDetails('el agua')).toMatchObject({ spanish: 'agua', type: 'noun', gender: 'f' })
    expect(autoDetails('los padres')).toMatchObject({ spanish: 'padres', type: 'noun', article: 'los' })
  })

  it('works out a bare word', () => {
    expect(autoDetails('escuchar')).toMatchObject({ spanish: 'escuchar', type: 'verb', typeSure: true })
    expect(autoDetails('vivir')).toMatchObject({ type: 'verb', typeSure: true })
    expect(autoDetails('canción')).toMatchObject({ type: 'noun', gender: 'f', genderSure: true })
    expect(autoDetails('rápidamente')).toMatchObject({ type: 'adverb' })
    expect(autoDetails('¿Qué tal?')).toMatchObject({ type: 'phrase' })
  })

  it('tells person nouns from adjective pairs', () => {
    expect(autoDetails('médico/a')).toMatchObject({ spanish: 'médico', type: 'noun', gender: 'm', feminine: 'médica' })
    expect(autoDetails('español/a')).toMatchObject({ spanish: 'español', type: 'adjective', feminine: 'española' })
  })

  it('saves only a gender it is sure about', () => {
    const sure = withAutoDetails({ ...emptyDraft(), spanish: 'la casa' })
    expect(sure).toMatchObject({ spanish: 'casa', type: 'noun', gender: 'f' })
    const unsure = withAutoDetails({ ...emptyDraft(), spanish: 'hotel' })
    expect(unsure.type).toBe('noun')
    expect(unsure.gender).toBeUndefined()
    const verb = withAutoDetails({ ...emptyDraft(), spanish: 'escuchar' })
    expect(verb).toMatchObject({ type: 'verb', gender: undefined, article: undefined })
  })

  it('keeps the article out of a noun the learner typed with one', () => {
    expect(splitArticle({ ...emptyDraft(), spanish: 'la mesa', type: 'noun' })).toMatchObject({ spanish: 'mesa', gender: 'f' })
    expect(splitArticle({ ...emptyDraft(), spanish: 'la semana que viene', type: 'phrase' }).spanish).toBe('la semana que viene')
    // A gender the learner picked wins over the typed article.
    expect(splitArticle({ ...emptyDraft(), spanish: 'el mar', type: 'noun', gender: 'mf' })).toMatchObject({ spanish: 'mar', gender: 'mf' })
  })
})
