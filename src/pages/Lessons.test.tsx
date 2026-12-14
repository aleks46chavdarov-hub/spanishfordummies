import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../lib/db'
import { todayIso } from '../lib/lessons'
import { Grammar } from './Grammar'
import { Lessons } from './Lessons'

// The page draws real database queries: a query the database can't answer (say, sorting by a field it doesn't index)
// fails here instead of on the phone.

beforeAll(() => {
  // jsdom has no picture addresses.
  URL.createObjectURL = vi.fn(() => 'blob:test')
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})
// Vitest runs without globals, so Testing Library doesn't tidy up by itself.
afterEach(cleanup)

const show = (page = <Lessons />) => render(<MemoryRouter initialEntries={['/lessons']}>{page}</MemoryRouter>)

describe('Notes page (lessons) and Grammar page', () => {
  it('invites you to log your first lesson when there is nothing yet', async () => {
    show()
    expect(await screen.findByText('Your lessons live here')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log your first lesson' })).toBeInTheDocument()
  })

  it('shows the lesson you are studying now and every lesson; the Grammar tab has the scores, sheets and files', async () => {
    const now = Date.now()
    await db.lessons.bulkAdd([
      { id: 'l1', date: '2026-11-03', title: 'Clase 1 · Saludos', notes: '', photoIds: [], createdAt: now - 1000 },
      { id: 'l2', date: todayIso(), title: 'Clase 13 · Ser y estar', notes: 'Deberes: página 31', photoIds: ['p1', 'p2'], createdAt: now },
    ])
    await db.photos.bulkAdd([
      { id: 'p2', lessonId: 'l2', blob: new Blob(['b']), createdAt: now + 2 },
      { id: 'p1', lessonId: 'l2', blob: new Blob(['a']), createdAt: now + 1 },
    ])
    await db.files.bulkAdd([
      { id: 'f1', lessonId: 'l2', name: 'Tema 5 - Ser y estar.docx', type: '', size: 2048, blob: new Blob(['x']), kind: 'word', text: 'Kuando usamos ser', createdAt: now },
      { id: 'f2', name: 'Verbos.pptx', type: '', size: 4096, blob: new Blob(['y']), kind: 'slides', createdAt: now - 5 },
    ])
    await db.grammarSheets.add({ id: 's1', order: 1, title: 'Ser y estar', blocks: [], tags: [] })
    await db.entries.add({
      id: 'e1',
      spanish: 'levantarse',
      spanishFolded: 'levantarse',
      bg: 'ставам',
      type: 'verb',
      tags: [],
      lessonId: 'l2',
      source: 'typed',
      createdAt: now,
      updatedAt: now,
      archived: false,
    })
    await db.practiceLogs.bulkAdd([
      { id: 'g1', topic: 'verb:regular', right: true, at: now },
      { id: 'g2', topic: 'verb:regular', right: false, at: now },
    ])

    show()
    expect((await screen.findAllByText('Clase 13 · Ser y estar')).length).toBe(2) // now studying + all lessons
    expect(screen.getAllByText('1 word · 2 photos · 1 file · notes')).toHaveLength(2)
    expect(screen.getByText('Today')).toBeInTheDocument()
    expect(screen.queryByText('Class today?')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /This lesson’s verbs \(1\)/ })).toHaveAttribute('href', '/practice/verbs?lesson=l2')
    expect(screen.getByRole('link', { name: '2 photos from this lesson' })).toBeInTheDocument()

    // All lessons, newest first
    const all = within(document.getElementById('all-lessons')!)
    const titles = all.getAllByRole('link').map((a) => a.textContent)
    expect(titles[0]).toContain('Clase 13')
    expect(titles[1]).toContain('Clase 1 · Saludos')
    // Grammar lives on its own tab now
    expect(document.getElementById('grammar')).toBeNull()

    cleanup()
    show(<Grammar />)
    // The practice score
    expect(await screen.findByText('Regular verbs')).toBeInTheDocument()
    expect(screen.getByText('1/2')).toBeInTheDocument()
    // The sheet, and both files (one from the lesson, one from the library)
    const grammar = within(await screen.findByRole('region', { name: 'Sheets and files' }))
    expect(grammar.getByText('Ser y estar')).toBeInTheDocument()
    expect(grammar.getByText('Tema 5 - Ser y estar')).toBeInTheDocument()
    expect(grammar.getByText('PowerPoint · Library')).toBeInTheDocument()
  })
})
