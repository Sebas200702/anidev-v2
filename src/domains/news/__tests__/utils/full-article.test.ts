/** An ordinary article publishes whole: the gate cuts and doubts nothing. */
import { describe, expect, it, vi } from 'vitest'
import { prepare } from '@news/services/composer/gate'
import { preparePage } from '@news/services/composer/page-draft'
import type { NewsDraft } from '@news/types'
import { article, catalog, page, read, story } from './full-article'
import { material } from './story-material'

vi.mock('@config/env', () => ({ env: { NEWS_AUTO_PUBLISH: 'true' } }))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: { publishedToday: async () => 0 },
}))
vi.mock('@ai/agents/news-checker', async () => ({
  checkNewsArticle: (
    await import('@news/__tests__/services/gate-fakes')
  ).answers(),
}))
vi.mock('@news/services/lit-artwork', () => ({
  litArtwork: async (images: unknown) => images,
}))
vi.mock('@news/services/news-artwork', () => ({
  newsArtworkService: {
    options: async () => [{ id: 8, type: 'banner', url: '/b' }],
    context: async () => null,
  },
}))

const record = {
  id: 7,
  type: 'announcement',
  shown: 'f',
  facts: 'f',
  signals: material().signals,
  links: [{ type: 'anime', id: 10, confidence: 1, isMain: true }],
  article: null,
} as never

describe('an article of some 240 words', () => {
  it('publishes with every sentence it was written with', async () => {
    const written = { written: article, catalog, modelName: 'groq/x' }
    const sources = { pages: [page], article: written }
    const draft = (
      await preparePage(story, sources, written)
    )?.build() as NewsDraft
    const ready = await prepare(
      record,
      { built: story, sources, isSuspicious: false },
      draft,
      'compose'
    )
    const texts = ready.draft.body.flatMap((block) =>
      block.type === 'paragraph' ? [block.text] : []
    )

    expect(read?.isMainRead).toBe(true)
    expect(texts).toEqual(article.body.map(({ text }) => text))
    expect(texts.join(' ').split(/\s+/).length).toBeGreaterThan(230)
    expect(ready.draft.title).toBe(article.headline)
    expect(ready.draft.standfirst).toBe(article.standfirst)
    expect(
      ready.decide({
        isStillShown: true,
        hasSureMain: true,
        isAdult: false,
        publishedToday: 0,
      })
    ).toEqual([])
  })
})
