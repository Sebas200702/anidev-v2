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

const findSourceMangaId = vi.fn()
vi.mock('@anime/repositories/anime-source-manga', () => ({
  animeSourceMangaRepository: { findSourceMangaId },
}))

const { animeSourceMangaService } = await import(
  '@anime/services/anime-source-manga'
)

beforeEach(() => {
  store.clear()
  findSourceMangaId.mockReset()
})

describe('animeSourceMangaService.findSourceMangaId', () => {
  it('hits the repository once per anime across two calls', async () => {
    findSourceMangaId.mockResolvedValue(44)
    expect(await animeSourceMangaService.findSourceMangaId(1)).toBe(44)
    expect(await animeSourceMangaService.findSourceMangaId(1)).toBe(44)
    expect(findSourceMangaId).toHaveBeenCalledTimes(1)
  })

  it('caches a null result too', async () => {
    findSourceMangaId.mockResolvedValue(null)
    expect(await animeSourceMangaService.findSourceMangaId(2)).toBeNull()
    expect(await animeSourceMangaService.findSourceMangaId(2)).toBeNull()
    expect(findSourceMangaId).toHaveBeenCalledTimes(1)
  })

  it('keys each anime separately', async () => {
    findSourceMangaId.mockResolvedValueOnce(5).mockResolvedValueOnce(6)
    expect(await animeSourceMangaService.findSourceMangaId(3)).toBe(5)
    expect(await animeSourceMangaService.findSourceMangaId(4)).toBe(6)
  })

  it('does not cache a failure', async () => {
    findSourceMangaId.mockRejectedValueOnce(new Error('db down'))
    await expect(animeSourceMangaService.findSourceMangaId(9)).rejects.toThrow()
    findSourceMangaId.mockResolvedValueOnce(1)
    expect(await animeSourceMangaService.findSourceMangaId(9)).toBe(1)
  })
})
