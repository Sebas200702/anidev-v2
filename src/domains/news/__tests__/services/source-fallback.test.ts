import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  reading,
  readNewsSources,
  readSourcePages,
  reset,
  state,
} from './gate-fakes'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/repositories/news-draft/repository', async () => ({
  newsDraftRepository: (await import('./gate-fakes')).repo,
}))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: { take: async () => 't', release: async () => {} },
}))
vi.mock('@ai/agents/news-writer/agent', async () => ({
  writeNewsArticle: (await import('./gate-fakes')).write,
}))
vi.mock('@news/services/composer/material', () => import('./gate-fakes'))
vi.mock('@news/services/news-artwork/service', async () => ({
  newsArtworkService: { options: (await import('./gate-fakes')).images },
}))
vi.mock('@news/services/source-pages', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-reader', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-checker', async () => ({
  checkNewsArticle: (await import('./gate-fakes')).reading,
}))
vi.mock('@news/services/public-change/service', async () => ({
  newsPublicChange: (await import('./gate-fakes')).changed,
}))

beforeEach(reset)

describe('a story no model could read on its pages', () => {
  it.each([
    [
      'no page may be read',
      () => readSourcePages.mockResolvedValue({ pages: [] }),
      'Only Anime News Network says it: Premiere date (Sousou no Frieren): January 15, 2027',
    ],
    [
      'no reader answers',
      () => readNewsSources.mockResolvedValue(null),
      'No model could read the news on its source page',
    ],
  ])('is held when %s', async (_, arrange, detail) => {
    arrange()
    state.isAlone = true
    await composeStory(7)

    expect(state.decided).toEqual([
      expect.objectContaining({ code: 'unconfirmed', detail }),
    ])
    expect(reading).not.toHaveBeenCalled()
  })
})
