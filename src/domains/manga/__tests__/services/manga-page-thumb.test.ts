/**
 * Page thumbnail resolver for the continue list.
 *
 * @module domains/manga/__tests__/services/manga-page-thumb
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    STREAM_SIGNING_SECRET: 'z'.repeat(32),
  },
}))
const pages = vi.hoisted(() => ({ resolveUpstream: vi.fn() }))
vi.mock('@manga/services/manga-pages', () => ({ mangaPagesService: pages }))
const cache = vi.hoisted(() => ({
  getCachedMangaPageList: vi.fn(),
  setCachedMangaPageList: vi.fn(),
}))
vi.mock('@manga/cache/manga-page-list', () => cache)
const safety = vi.hoisted(() => ({ isSafe: vi.fn() }))
vi.mock('@manga/repositories/manga-safety', () => ({
  mangaSafetyRepository: safety,
}))

import { mangaPageThumbService } from '@manga/services/manga-page-thumb'
import { verifyMangaImageToken } from '@manga/services/manga-image-token'

const COVER = '/media/manga/13/cover/large'
const upstream = {
  urls: ['https://cdn.example/p0.jpg', 'https://cdn.example/p1.jpg'],
  headers: { Referer: 'https://src.example/' },
}
const stored = { kind: 'stored', id: 5 } as const

const tokenOf = (location: string) =>
  verifyMangaImageToken(
    location.slice('/api/manga/image/'.length).split('?')[0] as string
  )

beforeEach(() => {
  vi.clearAllMocks()
  safety.isSafe.mockResolvedValue(true)
  cache.getCachedMangaPageList.mockResolvedValue(undefined)
  cache.setCachedMangaPageList.mockResolvedValue(undefined)
})

describe('mangaPageThumbService.resolve', () => {
  it('signs the saved page at the light size and caches the page list', async () => {
    pages.resolveUpstream.mockResolvedValue({ provider: 'x', ...upstream })
    const location = await mangaPageThumbService.resolve(13, stored, 1)
    expect(location).toMatch(/^\/api\/manga\/image\/[^?]+\?size=light$/)
    expect(tokenOf(location)).toEqual({
      url: upstream.urls[1],
      headers: upstream.headers,
    })
    expect(pages.resolveUpstream).toHaveBeenCalledWith(13, 5)
    expect(cache.setCachedMangaPageList).toHaveBeenCalledWith(13, 5, upstream)
  })

  it('serves a cached page list without calling a provider', async () => {
    cache.getCachedMangaPageList.mockResolvedValue(upstream)
    const location = await mangaPageThumbService.resolve(13, stored, 0)
    expect(tokenOf(location).url).toBe(upstream.urls[0])
    expect(pages.resolveUpstream).not.toHaveBeenCalled()
    expect(cache.setCachedMangaPageList).not.toHaveBeenCalled()
  })

  it('answers the cover, touching no page, for an adult or unknown work', async () => {
    safety.isSafe.mockResolvedValue(false)
    cache.getCachedMangaPageList.mockResolvedValue(upstream)
    await expect(mangaPageThumbService.resolve(13, stored, 0)).resolves.toBe(
      COVER
    )
    expect(cache.getCachedMangaPageList).not.toHaveBeenCalled()
    expect(pages.resolveUpstream).not.toHaveBeenCalled()
  })

  it('falls back to the cover when the page is not in the list', async () => {
    cache.getCachedMangaPageList.mockResolvedValue(upstream)
    await expect(mangaPageThumbService.resolve(13, stored, 9)).resolves.toBe(
      COVER
    )
  })

  it('falls back to the cover, caching nothing, when no provider answers', async () => {
    pages.resolveUpstream.mockResolvedValue({
      provider: null,
      urls: [],
      headers: {},
    })
    await expect(mangaPageThumbService.resolve(13, stored, 0)).resolves.toBe(
      COVER
    )
    pages.resolveUpstream.mockResolvedValue(undefined)
    await expect(mangaPageThumbService.resolve(13, stored, 0)).resolves.toBe(
      COVER
    )
    expect(cache.setCachedMangaPageList).not.toHaveBeenCalled()
  })

  it('falls back to the cover when resolving throws', async () => {
    pages.resolveUpstream.mockRejectedValue(new Error('db down'))
    await expect(mangaPageThumbService.resolve(13, stored, 0)).resolves.toBe(
      COVER
    )
  })

  it('falls back to the cover for a chapter known only by number', async () => {
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'numbered', number: 4 }, 0)
    ).resolves.toBe(COVER)
    expect(pages.resolveUpstream).not.toHaveBeenCalled()
  })

  it('only ever points under /api/manga/image/ or /media/manga/', async () => {
    cache.getCachedMangaPageList.mockResolvedValue(upstream)
    const outcomes = await Promise.all([
      mangaPageThumbService.resolve(13, stored, 0),
      mangaPageThumbService.resolve(13, stored, 50),
      mangaPageThumbService.resolve(13, { kind: 'numbered', number: 1 }, 0),
    ])
    for (const location of outcomes) {
      expect(location).toMatch(/^(\/api\/manga\/image\/|\/media\/manga\/)/)
    }
  })
})
