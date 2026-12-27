import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import { draftRow, story } from '@news/__tests__/services/composer-support'
import { material, signal } from '@news/__tests__/utils/story-material'
import { publishBlocker } from '@news/utils/publish-rules'

const repo = vi.hoisted(() => ({
  readStory: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
}))
const write = vi.hoisted(() => vi.fn())

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: { take: async () => 'token', release: vi.fn() },
}))
vi.mock('@ai/agents/news-writer/agent', () => ({ writeNewsArticle: write }))
vi.mock('@news/services/news-artwork/service', () => ({
  newsArtworkService: { options: async () => [] },
}))
vi.mock('@news/services/public-change/service', () => ({
  newsPublicChange: vi.fn(),
}))
vi.mock('@news/services/composer/material', () => ({
  loadMaterial: async () =>
    material({ signals: [signal({ facts: { dates: ['2027'] } })] }),
}))

beforeEach(() => {
  vi.resetAllMocks()
  repo.readStory.mockResolvedValue(story())
  repo.insertDraft.mockResolvedValue({ id: 3, slug: 'thin' })
})

describe('a story without its main claim', () => {
  it('waits for a person and calls no model', async () => {
    const result = await composeStory(7)

    expect(result).toMatchObject({ status: 'stored', needsFacts: true })
    expect(write).not.toHaveBeenCalled()
    const [, draft, decide, options] = repo.insertDraft.mock.calls[0]
    expect(decide({})).toEqual([
      { code: 'no-facts', detail: 'No event could be read from the headline' },
    ])
    expect(options.canPublish).toBe(false)
    expect(draft.title).toBe('Sousou no Frieren: not enough facts')
    expect(publishBlocker({ ...draft, language: 'en', isAdult: false })).toBe(
      'empty'
    )
  })

  it('is left as it is until the facts arrive', async () => {
    repo.readStory.mockResolvedValue(
      story(draftRow({ composedBy: 'template', isPlaceholder: true }))
    )

    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    expect(repo.insertDraft).not.toHaveBeenCalled()
    expect(repo.replaceDraft).not.toHaveBeenCalled()
  })
})
