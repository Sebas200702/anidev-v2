import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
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

describe('composeStory', () => {
  it('stores a model draft with the model name', async () => {
    const result = await composeStory(7)

    expect(result).toMatchObject({
      status: 'stored',
      articleId: 3,
      composedBy: 'model',
      quotaExhausted: false,
    })
    expect(repo.insertDraft).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        composedBy: 'model',
        modelName: 'gemini/flash',
      }),
      expect.any(Function),
      expect.anything()
    )
    expect(lock.release).toHaveBeenCalledWith(7, 'token')
  })

  it.each([
    ['not-found', null],
    ['exists', story(draftRow())],
    ['exists', story(draftRow({ status: 'published' }))],
  ])('skips with %s, without AI', async (reason, found) => {
    repo.readStory.mockResolvedValue(found)

    expect(await composeStory(7)).toMatchObject({ status: 'skipped', reason })
    expect(write).not.toHaveBeenCalled()
  })

  it('skips while another call holds the story', async () => {
    lock.take.mockResolvedValue(null)

    expect(await composeStory(7)).toMatchObject({ reason: 'busy' })
    expect(write).not.toHaveBeenCalled()
    expect(lock.release).not.toHaveBeenCalled()
  })

  it('falls back to the template and reports quotas', async () => {
    write.mockResolvedValue(failure('no-quota'))

    expect(await composeStory(7)).toMatchObject({
      composedBy: 'template',
      quotaExhausted: true,
    })
    expect(repo.insertDraft).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ composedBy: 'template', modelName: null }),
      expect.any(Function),
      expect.anything()
    )
  })

  it('releases the story when the write fails', async () => {
    repo.insertDraft.mockRejectedValue(new Error('db'))

    await expect(composeStory(7)).rejects.toThrow('db')
    expect(lock.release).toHaveBeenCalled()
  })
})
