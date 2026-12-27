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
  pendingStoryIds: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
}))
const lock = vi.hoisted(() => ({ take: vi.fn(), release: vi.fn() }))
const write = vi.hoisted(() => vi.fn())

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/compose-lock/cache', () => ({ composeLock: lock }))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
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
  it('replaces a model draft', async () => {
    repo.readStory.mockResolvedValue(story(draftRow()))

    expect(await recomposeStory(7)).toMatchObject({ status: 'stored' })
    expect(repo.replaceDraft).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ id: 3, updatedAt: 't1' }),
      expect.anything(),
      false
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

describe('composePending', () => {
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
