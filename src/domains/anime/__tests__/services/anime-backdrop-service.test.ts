/**
 * Tests for {@link animeBackdropService}.
 *
 * @module domains/anime/__tests__/services/anime-backdrop-service
 * @remarks
 * The backdrop is the background (else banner) of the best candidate; it is
 * cached per scope, and a failure degrades to no backdrop.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { findBest, cacheGet, cacheSet } = vi.hoisted(() => ({
  findBest: vi.fn(),
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@anime/repositories/anime-backdrop', () => ({
  animeBackdropRepository: { findBest },
}))
vi.mock('@anime/cache/anime-backdrop', () => ({
  animeBackdropCache: { get: cacheGet, set: cacheSet },
}))

const { animeBackdropService } = await import('@anime/services/anime-backdrop')

beforeEach(() => {
  vi.clearAllMocks()
  cacheGet.mockResolvedValue(null)
})

describe('animeBackdropService', () => {
  it('builds the media URL of the picked anime and caches it', async () => {
    findBest.mockResolvedValue({ animeId: 5, mediaType: 'background' })

    await expect(animeBackdropService.getBackdropUrl([9, 5, 9])).resolves.toBe(
      '/media/anime/5/background?r=2'
    )
    expect(findBest).toHaveBeenCalledWith([5, 9])
    expect(cacheSet).toHaveBeenCalledWith('ids:5,9', {
      url: '/media/anime/5/background?r=2',
    })
  })

  it('serves a cached pick without loading candidates', async () => {
    cacheGet.mockResolvedValue({ url: '/media/anime/1/banner?r=2' })
    const loadIds = vi.fn()

    await expect(
      animeBackdropService.getScopedBackdropUrl('character:1', loadIds)
    ).resolves.toBe('/media/anime/1/banner?r=2')
    expect(loadIds).not.toHaveBeenCalled()
  })

  it('caches the absence of artwork and answers undefined', async () => {
    findBest.mockResolvedValue(undefined)

    await expect(
      animeBackdropService.getScopedBackdropUrl('person:2', async () => [7])
    ).resolves.toBeUndefined()
    expect(cacheSet).toHaveBeenCalledWith('person:2', { url: undefined })
  })

  it('degrades to undefined when a source fails', async () => {
    findBest.mockRejectedValue(new Error('db down'))

    await expect(
      animeBackdropService.getBackdropUrl([1])
    ).resolves.toBeUndefined()
    expect(cacheSet).not.toHaveBeenCalled()
  })
})
