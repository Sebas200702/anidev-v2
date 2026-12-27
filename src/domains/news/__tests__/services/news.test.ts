import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newsArticleRowFixture } from '@news/fixtures'
import { clearNewsArticle } from '@news/cache/news'
import { newsService } from '@news/services/news'

const store = vi.hoisted(() => new Map<string, unknown>())
const repo = vi.hoisted(() => ({
  findPublished: vi.fn(),
  countPublished: vi.fn(),
  findPublishedById: vi.fn(),
}))

const keys = vi.hoisted(() => new Map<string, string>())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/client', () => ({
  redis: {
    get: async (key: string) => keys.get(key) ?? null,
    set: async (key: string, value: string, mode?: string) => {
      if (mode !== 'NX' || !keys.has(key)) keys.set(key, value)
    },
  },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async (key: string) => store.get(key) ?? null),
  cacheSet: vi.fn(async (key: string, value: unknown) => {
    store.set(key, value)
  }),
}))
vi.mock('@news/repositories/news-article', () => ({
  newsArticleRepository: repo,
}))

beforeEach(() => {
  store.clear()
  keys.clear()
  vi.clearAllMocks()
  repo.findPublished.mockResolvedValue([
    { ...newsArticleRowFixture, mainEntity: null },
  ])
  repo.countPublished.mockResolvedValue(1)
  repo.findPublishedById.mockResolvedValue(newsArticleRowFixture)
})

describe('newsService', () => {
  it('lists cards with their total and caches the page', async () => {
    const first = await newsService.list()
    expect(first.total).toBe(1)
    expect(first.items).toHaveLength(1)
    expect(await newsService.list({ page: 1 })).toEqual(first)
    expect(repo.findPublished).toHaveBeenCalledOnce()
  })

  it('keeps one cache entry per filter', async () => {
    await newsService.list()
    await newsService.list({ type: 'trailer' })
    expect(repo.findPublished).toHaveBeenCalledTimes(2)
  })

  it('reads an article once, then from cache', async () => {
    expect(await newsService.getArticle(1)).toMatchObject({ id: 1 })
    await newsService.getArticle(1)
    expect(repo.findPublishedById).toHaveBeenCalledOnce()
  })

  it('reads a missing or unpublished article as null, uncached', async () => {
    repo.findPublishedById.mockResolvedValue(null)
    expect(await newsService.getArticle(9)).toBeNull()
    expect(store.size).toBe(0)
  })

  it('lists the articles of one entity', async () => {
    await newsService.listForEntity('anime', 5)
    expect(repo.findPublished).toHaveBeenCalledWith({
      page: 1,
      limit: 4,
      language: 'en',
      entityType: 'anime',
      entityId: 5,
    })
  })
})

describe('a read that began before a change', () => {
  it('does not fill the cache read afterwards', async () => {
    let finish = (_: unknown) => {}
    repo.findPublishedById.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        })
    )
    const early = newsService.getArticle(1)
    await vi.waitFor(() => expect(repo.findPublishedById).toHaveBeenCalled())
    await clearNewsArticle(1)
    finish(newsArticleRowFixture)
    await early
    repo.findPublishedById.mockResolvedValue(null)

    expect(await newsService.getArticle(1)).toBeNull()
  })
})
