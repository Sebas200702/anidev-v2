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
vi.mock('@manga/repositories/manga-chapter', () => ({
  mangaChapterRepository: repo,
}))

const client = vi.hoisted(() => ({ requestPages: vi.fn() }))
vi.mock('@manga/services/manga-provider-client', () => ({
  mangaProviderClient: client,
}))

const health = vi.hoisted(() => ({
  recordMangaSourceFailure: vi.fn(async () => undefined),
  getFailedMangaProviders: vi.fn(async () => new Set<string>()),
}))
vi.mock('@manga/cache/manga-source-health', () => health)

const { mangaPagesService } = await import('@manga/services/manga-pages')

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

  it('returns format text and paragraphs without minting image proxy tokens', async () => {
    repo.getChapterSources.mockResolvedValue({
      ...chapter,
      sources: [{ provider: 'freewebnovel', ref: 'fwn-1', priority: 10 }],
    })
    client.requestPages.mockResolvedValue({
      status: 'ok',
      format: 'text',
      pages: [],
      text: ['Once upon a time.', 'The end.'],
      headers: {},
    })
    const result = await mangaPagesService.getPages(13, 7)
    expect(result).toEqual({
      chapter: { id: 7, number: 12, language: 'es-419' },
      provider: 'freewebnovel',
      providers: ['freewebnovel'],
      format: 'text',
      pages: [],
      text: ['Once upon a time.', 'The end.'],
    })
  })

  it('uses preferredProvider directly and does not fall back when it fails', async () => {
    repo.getChapterSources.mockResolvedValue(chapter)
    client.requestPages.mockResolvedValueOnce({
      status: 'ok',
      pages: ['https://b/1.jpg'],
      headers: {},
    })
    const ok = await mangaPagesService.getPages(13, 7, 'manhwaweb')
    expect(ok.provider).toBe('manhwaweb')
    expect(ok.providers).toEqual(['mangadex', 'manhwaweb'])
    expect(client.requestPages).toHaveBeenCalledTimes(1)
    expect(client.requestPages).toHaveBeenCalledWith({
      provider: 'manhwaweb',
      ref: 'mw-1',
      language: 'es-419',
    })

    client.requestPages.mockReset()
    client.requestPages.mockResolvedValueOnce({ status: 'failed' })
    const failed = await mangaPagesService.getPages(13, 7, 'manhwaweb')
    expect(failed.provider).toBeNull()
    expect(failed.pages).toEqual([])
    expect(failed.providers).toEqual(['mangadex', 'manhwaweb'])
    expect(client.requestPages).toHaveBeenCalledTimes(1)
  })
})
