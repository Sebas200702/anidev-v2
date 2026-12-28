/** What a round spends on a story whose pages cannot be read, or need not. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  env,
  readNewsSources,
  readSourcePages,
  repo,
  reset,
  state,
  write,
} from './gate-fakes'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/repositories/news-draft/repository', async () => ({
  newsDraftRepository: (await import('./gate-fakes')).repo,
}))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: {
    isFirstAsk: async () => true,
    take: async () => 't',
    release: async () => {},
  },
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

describe('the models a round asks', () => {
  it('opens no page and asks nobody while a failed reading waits', async () => {
    readNewsSources.mockResolvedValue(null)
    for (let round = 0; round < 3; round++) {
      expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    }
    expect(readSourcePages).toHaveBeenCalledTimes(1)
    expect(readNewsSources).toHaveBeenCalledTimes(1)
    expect(write).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('needs no reader when the facts make an article by hand', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    expect(await composeStory(7)).toMatchObject({ composedBy: 'model' })
    expect(readSourcePages).not.toHaveBeenCalled()
    expect(readNewsSources).not.toHaveBeenCalled()
  })

  it('still reads the page of a story of one sentence', async () => {
    env.NEWS_AUTO_PUBLISH = undefined
    state.facts = {
      labelled: true,
      events: ['premiere'],
      eventWork: 'Sousou no Frieren',
      dated: ['premiere|2027-01-15|Sousou no Frieren'],
    }
    await composeStory(7)
    expect(readNewsSources).toHaveBeenCalledTimes(1)
  })
})
