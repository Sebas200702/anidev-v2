/**
 * Tests for {@link homeTrendingService}.
 *
 * @module domains/search/__tests__/services/home-trending-service
 * @remarks
 * `withCache` computes and stores when `shouldCache` allows it (spied); the
 * repository and the anime media service are mocked, the mappers are real.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

interface CacheOptions {
  key: string
  compute: () => Promise<unknown>
  shouldCache: (value: unknown) => boolean
  setCache: (key: string, value: unknown) => Promise<void>
}

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withCache: vi.fn(async (options: CacheOptions) => {
    const value = await options.compute()
    if (options.shouldCache(value)) await options.setCache(options.key, value)
    return value
  }),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

const repository = vi.hoisted(() => ({
  getAnime: vi.fn(),
  getManga: vi.fn(),
  getCharacter: vi.fn(),
  getMusic: vi.fn(),
  getArtist: vi.fn(),
  getStudio: vi.fn(),
  getMagazine: vi.fn(),
  getStaff: vi.fn(),
}))
vi.mock('@search/repositories/home-trending', () => ({
  homeTrendingRepository: repository,
}))
vi.mock('@media/services/get-anime-media', () => ({
  getAnimeMediaByIds: vi.fn().mockResolvedValue({}),
}))

const cache = await import('@lib/cache')
const { homeTrendingService } = await import('@search/services/home-trending')

const work = { malId: 1, title: 'Work' }

const stubAllPicks = () => {
  repository.getAnime.mockResolvedValue({ malId: 21, title: 'One Piece' })
  repository.getManga.mockResolvedValue({
    malId: 2,
    title: 'Berserk',
    authors: [],
  })
  repository.getCharacter.mockResolvedValue({
    malId: 3,
    name: 'Gojou, Satoru',
    series: [],
    voices: [],
    appearances: 1,
  })
  repository.getMusic.mockResolvedValue({
    id: 4,
    title: 'Believe',
    artists: [],
  })
  repository.getArtist.mockResolvedValue({ id: 5, name: 'LiSA', topSongs: [] })
  repository.getStudio.mockResolvedValue({
    malId: 6,
    title: 'MAPPA',
    works: [work],
  })
  repository.getMagazine.mockResolvedValue({ title: 'Jump', works: [work] })
  repository.getStaff.mockResolvedValue({ malId: 8, name: 'X', works: [work] })
}

describe('homeTrendingService.getDossier', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubAllPicks()
  })

  it('returns one entry per catalog, in switcher order', async () => {
    const entries = await homeTrendingService.getDossier()

    expect(entries.map((entry) => entry.kind)).toEqual([
      'anime',
      'manga',
      'character',
      'music',
      'artist',
      'studio',
      'magazine',
      'staff',
    ])
  })

  it('reads the music pick from the anime pick', async () => {
    await homeTrendingService.getDossier()
    expect(repository.getMusic).toHaveBeenCalledWith(21)
  })

  it('omits a pick that fails or finds nothing, without caching', async () => {
    repository.getManga.mockRejectedValueOnce(new Error('db down'))
    repository.getStaff.mockResolvedValueOnce(undefined)

    const entries = await homeTrendingService.getDossier()

    const kinds = entries.map((entry) => entry.kind)
    expect(kinds).not.toContain('manga')
    expect(kinds).not.toContain('staff')
    expect(kinds).toHaveLength(6)
    expect(cache.cacheSet).not.toHaveBeenCalled()
  })

  it('caches the dossier for a day under its versioned key', async () => {
    await homeTrendingService.getDossier()

    const [{ key }] = vi.mocked(cache.withCache).mock.calls[0]
    expect(key).toBe('search:home-trending:v1')
    expect(cache.cacheSet).toHaveBeenCalledWith(key, expect.any(Array), {
      ttlSeconds: 86_400,
    })
  })
})
