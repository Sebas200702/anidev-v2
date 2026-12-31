import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composePending, recomposeStory } from '@news/services/composer'
import {
  answer,
  draftRow,
  failure,
  story,
} from '@news/__tests__/services/composer-support'
import { material } from '@news/__tests__/utils/story-material'

const repo = vi.hoisted(() => ({
  readStory: vi.fn(),
  dueDrafts: vi.fn(),
  pendingStoryIds: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  markFacts: vi.fn(),
  markAsked: vi.fn(),
}))
const lock = vi.hoisted(() => ({ take: vi.fn(), release: vi.fn() }))
const write = vi.hoisted(() => vi.fn())

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/recheck/thin', () => ({
  thinStories: { list: async () => [], add: async () => {} },
}))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: { ...lock, isFirstAsk: async () => true },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
vi.mock('@ai/agents/news-checker', () => ({
  checkNewsArticle: async () => ({ ok: false }),
}))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: { options: async () => [], context: async () => null },
}))
vi.mock('@news/services/public-change/service', () => ({
  newsPublicChange: vi.fn(),
}))
vi.mock('@news/services/composer/material', () => ({
  loadMaterial: async () => material(),
}))

beforeEach(() => {
  vi.resetAllMocks()
  lock.take.mockResolvedValue('token')
  repo.readStory.mockResolvedValue(story())
  repo.insertDraft.mockResolvedValue({ id: 3, slug: 'frieren-returns' })
  repo.replaceDraft.mockResolvedValue({ id: 3, slug: 'frieren-returns' })
  write.mockResolvedValue(answer)
})

describe('recomposeStory', () => {
  it('writes again when a person asks, facts unchanged or not', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))

    await recomposeStory(7)
    await recomposeStory(7)

    expect(write).toHaveBeenCalledTimes(2)
  })

  it('asks the writer once, whatever the provider answers', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))
    write.mockResolvedValue(failure('no-provider'))

    await recomposeStory(7)

    expect(write).toHaveBeenCalledTimes(1)
  })

  it('replaces a model draft', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))

    expect(await recomposeStory(7)).toMatchObject({ status: 'stored' })
    expect(repo.replaceDraft).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ id: 3, updatedAt: 't1' }),
      expect.anything(),
      false,
      expect.any(Function),
      expect.objectContaining({ canPublish: false })
    )
  })

  it.each([
    draftRow({ status: 'published' }),
    draftRow({ status: 'discarded' }),
    draftRow({ composedBy: 'person' }),
    draftRow({ approvedAt: 'x' }),
  ])('leaves $status by $composedBy alone', async (article) => {
    repo.readStory.mockResolvedValue(story(article))

    expect(await recomposeStory(7)).toMatchObject({
      reason: 'not-replaceable',
    })
    expect(write).not.toHaveBeenCalled()
  })

  it('keeps a model draft when no model answers', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))
    write.mockResolvedValue(failure('no-provider'))

    expect(await recomposeStory(7)).toMatchObject({ reason: 'no-model' })
    expect(repo.replaceDraft).not.toHaveBeenCalled()
  })

  it('reports a draft edited while it was being written', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))
    repo.replaceDraft.mockResolvedValue(null)

    expect(await recomposeStory(7)).toMatchObject({ reason: 'changed' })
  })
})

describe('recomposeStory with the version of an editor', () => {
  it('writes nothing over a draft saved since', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))

    expect(
      await recomposeStory(7, { overwrite: true, version: 't0' })
    ).toMatchObject({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  })

  it('replaces the draft of that version', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))

    expect(await recomposeStory(7, { version: 't1' })).toMatchObject({
      status: 'stored',
    })
  })
})

describe('composePending', () => {
  beforeEach(() => repo.dueDrafts.mockResolvedValue([]))

  it('stops when the quotas are exhausted', async () => {
    repo.pendingStoryIds.mockResolvedValue([9, 8, 7])
    write.mockResolvedValue(failure('no-quota'))

    const run = await composePending()

    expect(run.stopped).toBe('quota')
    expect(run.results).toHaveLength(1)
  })

  it('counts only stored drafts against the limit', async () => {
    repo.pendingStoryIds.mockResolvedValue([9, 8, 7])
    repo.readStory.mockResolvedValueOnce(null)

    const run = await composePending({ limit: 1 })

    expect(run.results.map((r) => r.status)).toEqual(['skipped', 'stored'])
    expect(run.stopped).toBeNull()
  })
})
