/**
 * Tests for {@link mangaBackdropService}.
 *
 * @module domains/manga/__tests__/services/manga-backdrop-service
 * @remarks
 * A work prefers its own banner, then the artwork of its anime; a magazine
 * prefers the adapting anime, then a series banner.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { findBannerMangaId, findAnimeIdsByTitle, getScopedBackdropUrl } =
  vi.hoisted(() => ({
    findBannerMangaId: vi.fn(),
    findAnimeIdsByTitle: vi.fn(),
    getScopedBackdropUrl: vi.fn(),
  }))
vi.mock('@manga/repositories/manga-backdrop', () => ({
  mangaBackdropRepository: { findBannerMangaId, findAnimeIdsByTitle },
}))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getScopedBackdropUrl },
}))

const { mangaBackdropService } = await import('@manga/services/manga-backdrop')

beforeEach(() => {
  vi.clearAllMocks()
  findAnimeIdsByTitle.mockResolvedValue([3])
  getScopedBackdropUrl.mockImplementation(
    async (_scope: string, load: () => Promise<number[]>) => {
      await load()
      return undefined
    }
  )
})

describe('mangaBackdropService', () => {
  it('uses the own banner before any anime', async () => {
    findBannerMangaId.mockResolvedValue(2)

    await expect(mangaBackdropService.getWorkBackdropUrl(2, [1])).resolves.toBe(
      '/media/manga/2/banner?r=2'
    )
    expect(getScopedBackdropUrl).not.toHaveBeenCalled()
  })

  it('offers related and same-title anime when there is no banner', async () => {
    findBannerMangaId.mockResolvedValue(undefined)
    getScopedBackdropUrl.mockResolvedValue('/media/anime/1/background?r=2')

    await expect(mangaBackdropService.getWorkBackdropUrl(2, [1])).resolves.toBe(
      '/media/anime/1/background?r=2'
    )
    expect(getScopedBackdropUrl).toHaveBeenCalledWith(
      'manga:2',
      expect.any(Function)
    )
  })

  it('falls back to a series banner, then to nothing', async () => {
    findBannerMangaId.mockResolvedValueOnce(8)
    await expect(
      mangaBackdropService.getSeriesBackdropUrl('magazine:1', [8, 9])
    ).resolves.toBe('/media/manga/8/banner?r=2')

    findBannerMangaId.mockResolvedValueOnce(undefined)
    await expect(
      mangaBackdropService.getSeriesBackdropUrl('magazine:1', [8, 9])
    ).resolves.toBeUndefined()
  })
})
