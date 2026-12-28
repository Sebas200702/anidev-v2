/** The history in the words of the page, and the line of decisions. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const repo = vi.hoisted(() => ({ history: vi.fn(), decisions: vi.fn() }))
vi.mock('@news/repositories/news-event', () => ({ newsEventRepository: repo }))

const { decisionLine, loadHistory } = await import(
  '@news/services/review-pages/history'
)
const at = '2026-12-20 10:00:00+00'

beforeEach(() => {
  repo.history.mockReset()
  repo.decisions.mockReset()
})

describe('history', () => {
  it('says who: you, another editor, a gone account or the system', async () => {
    repo.history.mockResolvedValue([
      { kind: 'edited', actor: 'person', actorId: 'me', at },
      { kind: 'published', actor: 'person', actorId: 'ed-2', at },
      { kind: 'discarded', actor: 'person', actorId: null, at },
      { kind: 'written', actor: 'system', actorId: null, at },
    ])
    const rows = await loadHistory(1, 'me')
    expect(rows.map(({ what, who }) => `${what} ${who}`)).toEqual([
      'Edited You',
      'Published Editor',
      'Discarded Editor',
      'Written System',
    ])
  })
})

describe('decisionLine', () => {
  it('sums what was done with what the system would publish', async () => {
    repo.decisions.mockResolvedValue({ asIs: 9, edited: 2, discarded: 1 })
    expect(await decisionLine()).toBe(
      'Would have published 12 · you published 9 as is, edited 2, discarded 1'
    )
  })

  it('says nothing without data', async () => {
    repo.decisions.mockResolvedValue({ asIs: 0, edited: 0, discarded: 0 })
    expect(await decisionLine()).toBeNull()
  })
})
