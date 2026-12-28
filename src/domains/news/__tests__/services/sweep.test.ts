/** The drafts held from before the switch: written again, or given up. */
import './gate-mocks'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composePending, composeStory } from '@news/services/composer'
import { retryHeld } from '@news/services/composer/service'
import type { Doubt } from '@news/utils/news-doubts'
import { draftRow, story } from './composer-support'
import {
  authorNewsArticle,
  env,
  evidence,
  reading,
  repo,
  reset,
  sure,
} from './gate-fakes'

vi.mock('@news/services/composer/recheck-due', () => ({ recheckDue: vi.fn() }))
vi.mock('@news/services/composer/pace', () => ({
  freshMinute: async () => {},
  notePageRequest: () => {},
}))
vi.mock('@news/cache/recheck', () => ({
  thinStories: { list: async () => [] },
}))

const mark = { detail: 'f', kind: 'k' }
const held = (over = {}, more = {}) =>
  repo.readStory.mockResolvedValue({
    ...story(draftRow({ mark, isTouched: false, ...over })),
    links: [sure],
    ...more,
  })

beforeEach(() => {
  reset()
  Object.assign(repo, {
    pendingStoryIds: vi.fn(async () => []),
    unwrittenMarks: vi.fn(async () => new Map()),
    markFacts: vi.fn(),
  })
  repo.heldStoryIds.mockResolvedValue([7])
  repo.replaceDraft.mockImplementation(async (...args) => {
    const [decide, options] = [args[4], args[5]]
    const doubts = decide(evidence) as Doubt[]
    const isPublished = options.canPublish && !doubts.length
    const isDiscarded = !isPublished && !!options.isFinal?.(doubts)
    return { id: 3, slug: 'a', isPublished, isDiscarded }
  })
})

describe('a draft held from before the switch', () => {
  it('is written again and published', async () => {
    held()
    const { results } = await composePending()
    expect(results).toMatchObject([{ status: 'stored', isPublished: true }])
    expect(repo.replaceDraft.mock.calls[0][5].isAutomatic).toBe(true)
  })

  it.each([
    ['too old', { newsAtMs: Date.now() - 8 * 86_400_000 }],
    ['about somebody', { type: 'obituary' }],
  ])('is given up when it is %s, with no model', async (_, more) => {
    held({}, more)
    const { results } = await composePending()
    expect(results).toMatchObject([{ isPublished: false, isDiscarded: true }])
    expect(authorNewsArticle).not.toHaveBeenCalled()
  })

  it('waits while its readers are down, and is left as it is', async () => {
    held()
    reading.mockResolvedValue({ ok: false })
    for (let round = 0; round < 3; round++) {
      expect(await retryHeld(7)).toMatchObject({ reason: 'waiting' })
    }
    expect(repo.replaceDraft).not.toHaveBeenCalled()
    expect(authorNewsArticle).toHaveBeenCalledOnce()
  })

  it.each([
    ['a person edited', { isTouched: true }],
    ['a person wrote', { composedBy: 'person' }],
    ['a person approved once', { approvedAt: 't0' }],
    ['is published', { status: 'published' }],
    ['is given up', { status: 'discarded' }],
  ])('is not touched when it %s', async (_, over) => {
    held(over)
    expect(await retryHeld(7)).toMatchObject({ reason: 'exists' })
    expect(repo.replaceDraft).not.toHaveBeenCalled()
  })

  it('stays with the switch off, and for a plain call', async () => {
    held()
    expect(await composeStory(7)).toMatchObject({ reason: 'exists' })
    env.NEWS_AUTO_PUBLISH = 'false'
    await composePending()
    expect(repo.heldStoryIds).not.toHaveBeenCalled()
  })
})
