/**
 * Unit tests for the manga chapter pages service.
 *
 * @module domains/manga/__tests__/services/manga-pages
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: { NODE_ENV: 'test', STREAM_SIGNING_SECRET: 'z'.repeat(32) },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const repo = vi.hoisted(() => ({ getChapterSources: vi.fn() }))
vi.mock('../../repositories/manga-chapter', () => ({
  mangaChapterRepository: repo,
}))

const client = vi.hoisted(() => ({ requestPages: vi.fn() }))
vi.mock('../../services/manga-provider-client', () => ({
  mangaProviderClient: client,
}))

const health = vi.hoisted(() => ({
  recordMangaSourceFailure: vi.fn(async () => undefined),
  getFailedMangaProviders: vi.fn(async () => new Set<string>()),
}))
vi.mock('../../cache/manga-source-health', () => health)

const resolve = vi.hoisted(() => ({
  refreshLanguage: vi.fn(async () => true),
}))
vi.mock('../../services/manga-resolve', () => ({
  mangaResolveService: resolve,
}))

const { mangaPagesService } = await import('../../services/manga-pages')

const chapter = {
  id: 7,
  language: 'es-419',
  number: '12.00',
  sources: [
    { provider: 'mangadex', ref: 'md-1', priority: 10 },
    { provider: 'manhwaweb', ref: 'mw-1', priority: 20 },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  health.getFailedMangaProviders.mockResolvedValue(new Set())
})

describe('mangaPagesService.getPages', () => {
  it('answers empty when the chapter is unknown', async () => {
    repo.getChapterSources.mockResolvedValue(undefined)
    expect(await mangaPagesService.getPages(13, 7)).toEqual({
      chapter: undefined,
      provider: null,
      pages: [],
    })
    expect(client.requestPages).not.toHaveBeenCalled()
  })

  it('returns signed proxy urls from the first provider that answers', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages.mockResolvedValue({
      status: 'ok',
      pages: ['https://a/1.jpg', 'https://a/2.jpg'],
      headers: {},
    })
    const result = await mangaPagesService.getPages(13, 7)
    expect(result.provider).toBe('mangadex')
    expect(result.chapter).toEqual({ id: 7, number: 12, language: 'es-419' })
    expect(result.pages).toHaveLength(2)
    expect(result.pages[0]).toMatchObject({ index: 0 })
    expect(result.pages[0].url).toMatch(
      /^\/api\/manga\/image\/[\w-]+\.[0-9a-f]{64}$/
    )
    expect(result.pages[0].url).not.toContain('a/1.jpg')
    expect(client.requestPages).toHaveBeenCalledWith({
      provider: 'mangadex',
      ref: 'md-1',
      language: 'es-419',
    })
  })

  it('falls through to the next provider and records the failure silently', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages
      .mockResolvedValueOnce({ status: 'failed' })
      .mockResolvedValueOnce({
        status: 'ok',
        pages: ['https://b/1.jpg'],
        headers: { Referer: 'https://manhwaweb.com/' },
      })
    const result = await mangaPagesService.getPages(13, 7)
    expect(result.provider).toBe('manhwaweb')
    expect(health.recordMangaSourceFailure).toHaveBeenCalledWith(7, 'mangadex')
  })

  it('tries recently failing providers last without dropping them', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    health.getFailedMangaProviders.mockResolvedValue(new Set(['mangadex']))
    client.requestPages.mockResolvedValue({
      status: 'ok',
      pages: ['https://b/1.jpg'],
      headers: {},
    })
    const result = await mangaPagesService.getPages(13, 7)
    expect(result.provider).toBe('manhwaweb')
  })

  it('stays silent with empty pages when every provider fails', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages.mockResolvedValue({ status: 'failed' })
    const result = await mangaPagesService.getPages(13, 7)
    expect(result.pages).toEqual([])
    expect(result.provider).toBeNull()
  })

  it('asks for a fresh resolve of the chapter language when every provider fails', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages.mockResolvedValue({ status: 'failed' })
    await mangaPagesService.getPages(13, 7)
    expect(resolve.refreshLanguage).toHaveBeenCalledWith(13, 'es-419')
  })

  it('does not trigger a resolve when a provider answers', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages.mockResolvedValue({
      status: 'ok',
      pages: ['https://cdn/1.jpg'],
      headers: {},
    })
    await mangaPagesService.getPages(13, 7)
    expect(resolve.refreshLanguage).not.toHaveBeenCalled()
  })
})
