/**
 * Tests for {@link animeFullService}.
 *
 * @module domains/anime/__tests__/services/anime-full-service
 * @remarks
 * Exercises the compute pipeline in isolation (the cache wrapper mocked to run `compute`).
 * Covers the not-found path, parallel fan-out into the full mapper, and propagation of the music
 * stale flag into the result. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AnimeNotFoundError } from '@anime/errors/anime-not-found-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { runCompute, cachedValue, isDegraded, seenAtWrap } = vi.hoisted(() => ({
  seenAtWrap: { degradedCalls: -1 },
  runCompute: vi.fn(() => true),
  cachedValue: vi.fn(() => ({ malId: 5114 })),
  isDegraded: vi.fn(async () => false),
}))
const { markDegraded, clearDegraded } = vi.hoisted(() => ({
  markDegraded: vi.fn(),
  clearDegraded: vi.fn(),
}))
vi.mock('@anime/cache/anime-full', () => ({
  animeFullCache: {
    wrapStale: async (_malId: number, compute: () => Promise<unknown>) => {
      seenAtWrap.degradedCalls = isDegraded.mock.calls.length
      return runCompute()
        ? { value: await compute(), isStale: false }
        : { value: cachedValue(), isStale: false }
    },
    markDegraded,
    clearDegraded,
    isDegraded: isDegraded,
  },
}))

const {
  getAnimeByMalId,
  getGenres,
  getThemes,
  getDemographics,
  getSynonyms,
  getRelations,
  getRelationData,
  getProducers,
  getExternal,
  getAnimeMedia,
  getMusicByAnimeId,
  mapFull,
} = vi.hoisted(() => ({
  getAnimeByMalId: vi.fn(),
  getGenres: vi.fn(),
  getThemes: vi.fn(),
  getDemographics: vi.fn(),
  getSynonyms: vi.fn(),
  getRelations: vi.fn(),
  getRelationData: vi.fn(),
  getProducers: vi.fn(),
  getExternal: vi.fn(),
  getAnimeMedia: vi.fn(),
  getMusicByAnimeId: vi.fn(),
  mapFull: vi.fn(),
}))

vi.mock('@anime/repositories/anime', () => ({
  animeRepository: { getAnimeByMalId },
}))
vi.mock('@anime/repositories/anime-external', () => ({
  animeExternalRepository: { getExternalLinksByAnimeId: getExternal },
}))
vi.mock('@anime/repositories/anime-relations', () => ({
  animeRelationsRepository: {
    getRelatedAnimeByAnimeId: getRelations,
    getAnimeRelatedAnimeDataByAnimeId: getRelationData,
    getProducersByAnimeId: getProducers,
  },
}))
vi.mock('@anime/repositories/anime-taxonomy', () => ({
  animeTaxonomyRepository: {
    getGenresByAnimeId: getGenres,
    getThemesByAnimeId: getThemes,
    getDemographicsByAnimeId: getDemographics,
  },
}))
vi.mock('@anime/repositories/anime-title', () => ({
  animeTitleRepository: { getTitleSynonymsByAnimeId: getSynonyms },
}))
vi.mock('@media/services/get-anime-media', () => ({ getAnimeMedia }))
vi.mock('@music/services/anime-music', () => ({ getMusicByAnimeId }))
vi.mock('@anime/mappers/anime-full', () => ({ mapAnimeToFullDetails: mapFull }))

import { animeFullService } from '@anime/services/anime-full'

const primeRepos = () => {
  getGenres.mockResolvedValue([])
  getThemes.mockResolvedValue([])
  getDemographics.mockResolvedValue([])
  getSynonyms.mockResolvedValue([])
  getRelations.mockResolvedValue([])
  getRelationData.mockResolvedValue([])
  getExternal.mockResolvedValue({})
  getAnimeMedia.mockResolvedValue([])
}

describe('animeFullService.getAnimeFullByMalId', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    runCompute.mockReturnValue(true)
    isDegraded.mockResolvedValue(false)
    getProducers.mockResolvedValue([])
  })

  it('throws AnimeNotFoundError when the core row is missing', async () => {
    getAnimeByMalId.mockResolvedValue(null)

    await expect(
      animeFullService.getAnimeFullByMalId(5114)
    ).rejects.toBeInstanceOf(AnimeNotFoundError)
  })

  it('maps the aggregated payload and keeps a fresh result fresh', async () => {
    getAnimeByMalId.mockResolvedValue({ malId: 5114 })
    primeRepos()
    getMusicByAnimeId.mockResolvedValue({ value: [], isStale: false })
    mapFull.mockReturnValue({ malId: 5114 })

    const result = await animeFullService.getAnimeFullByMalId(5114)

    expect(mapFull).toHaveBeenCalledWith(
      expect.objectContaining({ anime: { malId: 5114 }, animeMusic: [] })
    )
    expect(result).toEqual({ value: { malId: 5114 }, isStale: false })
  })

  it('propagates the music stale flag into the result', async () => {
    getAnimeByMalId.mockResolvedValue({ malId: 5114 })
    primeRepos()
    getMusicByAnimeId.mockResolvedValue({ value: [], isStale: true })
    mapFull.mockReturnValue({ malId: 5114 })

    const result = await animeFullService.getAnimeFullByMalId(5114)

    expect(result.isStale).toBe(true)
  })

  it('reports isStale on cache hits while the degraded marker persists', async () => {
    runCompute.mockReturnValue(false)
    isDegraded.mockResolvedValue(true)

    const result = await animeFullService.getAnimeFullByMalId(5114)

    expect(getAnimeByMalId).not.toHaveBeenCalled()
    expect(result).toEqual({ value: { malId: 5114 }, isStale: true })
  })

  it('reads the degraded marker concurrently with the cache lookup', async () => {
    runCompute.mockReturnValue(false)

    await animeFullService.getAnimeFullByMalId(5114)

    expect(seenAtWrap.degradedCalls).toBe(1)
  })

  it('ignores a stale marker read when it recomputed fresh', async () => {
    getAnimeByMalId.mockResolvedValue({ malId: 5114 })
    primeRepos()
    getMusicByAnimeId.mockResolvedValue({ value: [], isStale: false })
    mapFull.mockReturnValue({ malId: 5114 })
    isDegraded.mockResolvedValue(true)

    const result = await animeFullService.getAnimeFullByMalId(5114)

    expect(result.isStale).toBe(false)
  })

  it('reports fresh on cache hits once recomputed fresh', async () => {
    runCompute.mockReturnValue(false)
    isDegraded.mockResolvedValue(false)

    const result = await animeFullService.getAnimeFullByMalId(5114)

    expect(result).toEqual({ value: { malId: 5114 }, isStale: false })
  })

  it('marks degraded on stale assembly and clears on fresh assembly', async () => {
    getAnimeByMalId.mockResolvedValue({ malId: 5114 })
    primeRepos()
    mapFull.mockReturnValue({ malId: 5114 })

    getMusicByAnimeId.mockResolvedValue({ value: [], isStale: true })
    await animeFullService.getAnimeFullByMalId(5114)
    expect(markDegraded).toHaveBeenCalledWith(5114)

    getMusicByAnimeId.mockResolvedValue({ value: [], isStale: false })
    await animeFullService.getAnimeFullByMalId(5114)
    expect(clearDegraded).toHaveBeenCalledWith(5114)
  })
})
