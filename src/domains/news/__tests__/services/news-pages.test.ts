import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  list: vi.fn(),
  getArticle: vi.fn(),
  listForEntity: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@news/services/news', () => ({ newsService: m }))
vi.mock('@news/services/news-sections', () => ({
  newsSectionService: { get: async () => ({}) },
}))
vi.mock('@news/repositories/news-article', () => ({
  newsArticleRepository: { findSignalFacts: async () => [] },
}))
vi.mock('@news/services/news-subjects', () => ({
  newsSubjectService: {
    get: async () => null,
    getCard: async () => null,
    artwork: async () => ({ hero: null, inline: [] }),
  },
}))

import { newsCardFixture } from '@news/fixtures'
import { newsPageService } from '@news/services/news-pages'

const card = (id: number, publishedAt: string) => ({
  ...newsCardFixture,
  id,
  publishedAt,
})

describe('newsPageService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('leads with the newest story and lists the rest by day', async () => {
    m.list.mockResolvedValue({
      total: 27,
      items: [
        card(3, '2026-12-26T02:00:00.000Z'),
        card(2, '2026-12-26T01:00:00.000Z'),
        card(1, '2026-12-25T01:00:00.000Z'),
      ],
    })
    const view = await newsPageService.getLanding('all', 1)
    expect(view.lead?.card.id).toBe(3)
    expect(view.days.map((d) => d.items.map((i) => i.card.id))).toEqual([
      [2],
      [1],
    ])
    expect(view.pageCount).toBe(2)
    expect(m.list).toHaveBeenCalledWith({ page: 1, limit: 25, tab: undefined })
  })

  it('has no lead after page one and asks the tab by name', async () => {
    m.list.mockResolvedValue({
      total: 14,
      items: [card(1, '2026-12-25T01:00:00.000Z')],
    })
    const view = await newsPageService.getLanding('trailers', 2)
    expect(view.lead).toBeNull()
    expect(view.days).toHaveLength(1)
    expect(m.list).toHaveBeenCalledWith({
      page: 2,
      limit: 25,
      tab: 'trailers',
    })
  })

  it('relates news of the same entry, then the latest, never itself', async () => {
    m.getArticle.mockResolvedValue({
      id: 1,
      body: [],
      entities: [{ type: 'anime', id: 9, isMain: true }],
    })
    m.listForEntity.mockResolvedValue([card(1, 'x'), card(2, 'x')])
    m.list.mockResolvedValue({ total: 3, items: [card(2, 'x'), card(3, 'x')] })
    const view = await newsPageService.getArticlePage(1)
    expect(view?.related.map((r) => r.card.id)).toEqual([2, 3])
  })

  it('is null for a draft, a discarded or an unknown article', async () => {
    m.getArticle.mockResolvedValue(null)
    await expect(newsPageService.getArticlePage(9)).resolves.toBeNull()
  })

  it('gives the home page no section without articles or on failure', async () => {
    m.list.mockResolvedValue({ total: 0, items: [] })
    await expect(newsPageService.getLatest()).resolves.toEqual([])
    m.list.mockRejectedValue(new Error('down'))
    await expect(newsPageService.getLatest()).resolves.toEqual([])
  })
})
