import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../lib/db'
import { SyncPage } from './Sync'

// The test browser counts as a computer, so the other device is "my phone".

beforeEach(async () => {
  await db.delete()
  await db.open()
})
afterEach(cleanup)

const show = () =>
  render(
    <MemoryRouter initialEntries={['/sync']}>
      <SyncPage />
    </MemoryRouter>,
  )
const buttonNames = () => screen.getAllByRole('button').map((b) => b.textContent?.trim())
// The buttons stay hidden until the page has counted the words.
const counted = (c: HTMLElement) => waitFor(() => expect(c.querySelector('.invisible')).toBeNull())

describe('Phone & computer page', () => {
  it('puts "Get" first on a new device: there is nothing to send yet', async () => {
    const { container } = show()
    await counted(container)
    expect(screen.getByText('No words here yet: get your phone’s notebook')).toBeInTheDocument()
    expect(buttonNames()).toEqual(['Get from my phone', 'Send to my phone'])
  })

  it('puts "Send" first once the notebook has words', async () => {
    await db.entries.add({
      id: 'e1',
      spanish: 'casa',
      spanishFolded: 'casa',
      bg: 'къща',
      type: 'noun',
      gender: 'f',
      tags: [],
      source: 'typed',
      createdAt: 1,
      updatedAt: 1,
      archived: false,
    })
    const { container } = show()
    await counted(container)
    expect(screen.getByText(/Not sent yet/)).toBeInTheDocument()
    expect(screen.queryByText(/No words here yet/)).not.toBeInTheDocument()
    expect(buttonNames()).toEqual(['Send to my phone', 'Get from my phone'])
  })
})
