/**
 * Tests for {@link animeSourceMangaService}.
 *
 * @module domains/anime/__tests__/services/anime-source-manga
 * @remarks Cache primitives are an in-memory map; the repository is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const store = new Map<string, unknown>()
vi.mock('@lib/cache', async () => {
  const { withCache } = await vi.importActual<
    typeof import('@lib/cache/cache-store')
  >('@lib/cache/cache-store')
  return {
    withCache,
    cacheGet: async (key: string) => store.get(key) ?? null,
    cacheSet: async (key: string, value: unknown) => {
      store.set(key, value)
    },
  }
})

const findSourceManga = vi.fn()
vi.mock('@anime/repositories/anime-source-manga', () => ({
  animeSourceMangaRepository: { findSourceManga },
}))

const { animeSourceMangaService } = await import(
  '@anime/services/anime-source-manga'
)

beforeEach(() => {
  store.clear()
  findSourceManga.mockReset()
})

describe('animeSourceMangaService.findSourceManga', () => {
  it('hits the repository once per anime across two calls', async () => {
    findSourceManga.mockResolvedValue({ malId: 44, title: 'Berserk' })
    expect(await animeSourceMangaService.findSourceManga(1)).toEqual({
      malId: 44,
      title: 'Berserk',
    })
    expect(await animeSourceMangaService.findSourceManga(1)).toEqual({
      malId: 44,
      title: 'Berserk',
    })
    expect(findSourceManga).toHaveBeenCalledTimes(1)
  })

  it('caches a null result too', async () => {
    findSourceManga.mockResolvedValue(null)
    expect(await animeSourceMangaService.findSourceManga(2)).toBeNull()
    expect(await animeSourceMangaService.findSourceManga(2)).toBeNull()
    expect(findSourceManga).toHaveBeenCalledTimes(1)
  })

  it('keys each anime separately', async () => {
    findSourceManga
      .mockResolvedValueOnce({ malId: 5, title: 'A' })
      .mockResolvedValueOnce({ malId: 6, title: 'B' })
    expect(await animeSourceMangaService.findSourceManga(3)).toEqual({
      malId: 5,
      title: 'A',
    })
    expect(await animeSourceMangaService.findSourceManga(4)).toEqual({
      malId: 6,
      title: 'B',
    })
  })

  it('does not cache a failure', async () => {
    findSourceManga.mockRejectedValueOnce(new Error('db down'))
    await expect(animeSourceMangaService.findSourceManga(9)).rejects.toThrow()
    findSourceManga.mockResolvedValueOnce({ malId: 1, title: 'X' })
    expect(await animeSourceMangaService.findSourceManga(9)).toEqual({
      malId: 1,
      title: 'X',
    })
  })

  it('keys the entry under a versioned prefix so old shapes are never read', async () => {
    store.set('anime:source-manga:7', { mangaId: 8 })
    findSourceManga.mockResolvedValue({ malId: 9, title: 'Berserk' })
    expect(await animeSourceMangaService.findSourceManga(7)).toEqual({
      malId: 9,
      title: 'Berserk',
    })
    expect(store.has('anime:source-manga:v2:7')).toBe(true)
  })
})
