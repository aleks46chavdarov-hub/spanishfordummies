import { beforeEach, describe, expect, it } from 'vitest'
import { loadDraft, saveDraft } from './draft'
import { emptyDraft } from './entries'

const now = new Date('2026-12-12T10:00:00').getTime()

describe('the unfinished new word', () => {
  beforeEach(() => localStorage.clear())

  it('comes back after the app closes', () => {
    saveDraft({ draft: { ...emptyDraft(), spanish: 'la vent', bg: 'прозо' }, tags: '', manual: false, at: now })
    expect(loadDraft(now + 60_000)?.draft).toMatchObject({ spanish: 'la vent', bg: 'прозо' })
  })

  it('is forgotten once saved, when empty, or after a few days', () => {
    saveDraft({ draft: { ...emptyDraft(), spanish: 'casa' }, tags: '', manual: false, at: now })
    saveDraft(null)
    expect(loadDraft(now)).toBeNull()

    saveDraft({ draft: { ...emptyDraft(), spanish: '  ' }, tags: '', manual: false, at: now })
    expect(loadDraft(now)).toBeNull()

    saveDraft({ draft: { ...emptyDraft(), spanish: 'casa' }, tags: '', manual: false, at: now })
    expect(loadDraft(now + 4 * 86_400_000)).toBeNull()
  })

  it('ignores a damaged value', () => {
    localStorage.setItem('efd.draft', '{oops')
    expect(loadDraft(now)).toBeNull()
  })
})
