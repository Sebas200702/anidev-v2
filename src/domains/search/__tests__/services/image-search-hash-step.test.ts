/**
 * Unit tests for the hash layer 0 of the image search (S13).
 *
 * @module domains/search/__tests__/services/image-search-hash-step
 */

import type { AnimeDB } from '@anime/types'
import { imageSearchResultSchema } from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    APP_BASE_URL: 'http://localhost:4321',
    IMAGE_SEARCH_LLM_API_KEY: undefined,
  },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
const warn = vi.fn()
vi.mock('@utils/logger-util', () => ({
  logger: { warn, error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))
vi.mock('@search/services/image-search/normalize-image', () => ({
  normalizeImageInput: async (i: unknown) => i,
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

const card = (malId: number): AnimeSearchCard => ({
  malId,
  title: `A${malId}`,
  year: 1998,
  status: 'Finished Airing',
  score: 8.75,
  type: 'TV',
  imageUrl: `/media/anime/${malId}/poster`,
  smallImageUrl: `/media/anime/${malId}/poster?size=small`,
  altImageText: `A${malId}`,
  titleEnglish: `A${malId}`,
  season: 'Spring',
  episodes: 26,
  rank: 42,
  studio: 'Sunrise',
})
const ref = (animeId: number) => ({ mediaId: 1, animeId, mediaType: 'poster' })
const near = (animeId: number, p: number, d: number) => ({
  ...ref(animeId),
  phashDistance: p,
  dhashDistance: d,
})
const bytes = new Uint8Array([1, 2, 3])
const variant = (label: 'original' | 'trimmed', phash: bigint) => ({
  label,
  phash,
  dhash: 2n,
})
const queryHashes = (over: Record<string, unknown> = {}) => ({
  sha256: 'abc',
  variants: [variant('original', 1n)],
  lowInformation: false,
  ...over,
})
const lref = (
  animeId: number,
  source: string,
  status = 'active',
  id = animeId * 10
) => ({ id, animeId, source, status, userId: null })
const lnear = (animeId: number, source: string, p: number, d: number) => ({
  ...lref(animeId, source),
  phashDistance: p,
  dhashDistance: d,
})
const emptyTrace = { topHit: null, confident: false, hits: [] }

describe('hash layer 0', () => {
  const traceMoe = vi.fn()
  const animeTrace = vi.fn()
  const llm = vi.fn()
  const findBySha256 = vi.fn()
  const findBySrc = vi.fn()
  const findNearest = vi.fn()
  const compute = vi.fn()
  const learnedSha = vi.fn()
  const learnedNearest = vi.fn()
  const incrementHit = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    traceMoe.mockResolvedValue(emptyTrace)
    animeTrace.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: [],
    })
    llm.mockResolvedValue({
      configured: false,
      confident: false,
      candidates: [],
      hint: null,
    })
    findBySha256.mockResolvedValue([])
    findBySrc.mockResolvedValue([])
    findNearest.mockResolvedValue([])
    compute.mockResolvedValue(queryHashes())
    learnedSha.mockResolvedValue([])
    learnedNearest.mockResolvedValue([])
    incrementHit.mockResolvedValue(undefined)
  })

  const deps = (extra: Partial<ImageSearchDeps> = {}): ImageSearchDeps => ({
    searchTraceMoe: traceMoe,
    searchAnimeTrace: animeTrace,
    searchWithVisionLlm: llm,
    findByAnilistIds: async () => [],
    findByTitles: async () => [],
    hydrate: async (rows: AnimeDB[]) => rows.map((r) => card(r.malId)),
    cacheGet: vi.fn(async () => null),
    cacheSet: vi.fn(),
    hash: {
      computeQueryHashes: compute,
      learned: {
        findBySha256: learnedSha,
        findNearest: learnedNearest,
        incrementHit,
      },
      findBySha256,
      findBySrc,
      findNearest,
      findAnimeByMalIds: async (ids) =>
        ids.map((malId) => ({ malId }) as unknown as AnimeDB),
    },
    ...extra,
  })
  const providersCalled = () =>
    traceMoe.mock.calls.length +
    animeTrace.mock.calls.length +
    llm.mock.calls.length

  it('short-circuits on an exact sha256 hit', async () => {
    findBySha256.mockResolvedValue([ref(5)])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r).toMatchObject({
      layer: 'hash',
      confident: true,
      layersTried: ['hash'],
      matchType: 'exact_match',
      hashMatch: { mediaType: 'poster', origin: 'catalog' },
    })
    expect(r.results.map((c) => c.malId)).toEqual([5])
    expect(findNearest).not.toHaveBeenCalled()
    expect(providersCalled()).toBe(0)
    const parsed = imageSearchResultSchema.safeParse(r)
    expect(parsed.error?.issues).toBeUndefined()
  })

  it('matches by src for url-only input without downloading', async () => {
    findBySrc.mockResolvedValue([ref(7)])
    const r = await imageSearchService.searchByImage(
      { url: 'https://cdn/x.jpg' },
      deps()
    )
    expect(findBySrc).toHaveBeenCalledWith('https://cdn/x.jpg')
    expect(findBySha256).not.toHaveBeenCalled()
    expect(r).toMatchObject({ layer: 'hash', matchType: 'exact_match' })
    expect(providersCalled()).toBe(0)
  })

  it('returns a perceptual match within thresholds with distances', async () => {
    findNearest.mockResolvedValue([near(9, 3, 4), near(9, 6, 9)])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r).toMatchObject({
      layer: 'hash',
      matchType: 'perceptual_match',
      hashMatch: {
        mediaType: 'poster',
        origin: 'catalog',
        phashDistance: 3,
        dhashDistance: 4,
      },
    })
    expect(providersCalled()).toBe(0)
  })

  it('falls through when two animes are within thresholds', async () => {
    findNearest.mockResolvedValue([near(9, 3, 4), near(10, 5, 6)])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('none')
    expect(r.layersTried).not.toContain('hash')
    expect(traceMoe).toHaveBeenCalled()
  })

  it('falls through when the best row exceeds a threshold', async () => {
    findNearest.mockResolvedValue([near(9, 9, 4)])
    expect(
      (await imageSearchService.searchByImage({ bytes }, deps())).layer
    ).toBe('none')
    findNearest.mockResolvedValue([near(9, 4, 11)])
    expect(
      (await imageSearchService.searchByImage({ bytes }, deps())).layer
    ).toBe('none')
  })

  it('falls through and logs when the repository throws', async () => {
    findBySha256.mockRejectedValue(new Error('db down'))
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('none')
    expect(traceMoe).toHaveBeenCalled()
    expect(warn).toHaveBeenCalled()
  })

  it('falls through when the step times out', async () => {
    findBySha256.mockReturnValue(new Promise(() => {}))
    const r = await imageSearchService.searchByImage(
      { bytes },
      deps({ budgetMs: 30 })
    )
    expect(r.layersTried).not.toContain('hash')
    expect(warn).toHaveBeenCalled()
  })

  it('falls through when hydration returns nothing', async () => {
    findBySha256.mockResolvedValue([ref(5)])
    const r = await imageSearchService.searchByImage(
      { bytes },
      deps({ hash: { ...deps().hash, findAnimeByMalIds: async () => [] } })
    )
    expect(r.layer).toBe('none')
    expect(traceMoe).toHaveBeenCalled()
  })

  it('leaves the no-match response identical to the cascade-only one', async () => {
    const { feedbackToken, ...r } = await imageSearchService.searchByImage(
      { bytes },
      deps()
    )
    expect(feedbackToken).toBeDefined()
    expect(r).toEqual({
      layer: 'none',
      confident: false,
      layersTried: ['trace_moe'],
      results: [],
      traceMoe: null,
      detections: [],
      llmHint: null,
    })
    expect(Object.keys(r)).not.toContain('matchType')
    expect(Object.keys(r)).not.toContain('hashMatch')
  })

  it('skips the hash layer in forced-provider modes', async () => {
    findBySha256.mockResolvedValue([ref(5)])
    await imageSearchService.searchByImage({ bytes, mode: 'trace_moe' }, deps())
    expect(findBySha256).not.toHaveBeenCalled()
  })

  describe('learned memory and query variants', () => {
    it('answers a learned exact hit without touching the cascade', async () => {
      learnedSha.mockResolvedValue([lref(11, 'llm')])
      const r = await imageSearchService.searchByImage({ bytes }, deps())
      expect(r).toMatchObject({
        layer: 'hash',
        matchType: 'exact_match',
        hashMatch: {
          mediaType: 'learned',
          origin: 'learned',
          learnedSource: 'llm',
        },
      })
      expect(r.results.map((c) => c.malId)).toEqual([11])
      expect(findNearest).not.toHaveBeenCalled()
      expect(providersCalled()).toBe(0)
      expect(incrementHit).toHaveBeenCalledWith(110)
      expect(imageSearchResultSchema.safeParse(r).success).toBe(true)
    })

    it('prefers the catalog over a conflicting automatic learned entry', async () => {
      findBySha256.mockResolvedValue([ref(5)])
      learnedSha.mockResolvedValue([lref(11, 'llm')])
      const r = await imageSearchService.searchByImage({ bytes }, deps())
      expect(r.results.map((c) => c.malId)).toEqual([5])
      expect(r.hashMatch?.origin).toBe('catalog')
      expect(incrementHit).not.toHaveBeenCalled()
    })

    it('matches perceptually through the trimmed variant in the learned memory', async () => {
      compute.mockResolvedValue(
        queryHashes({
          variants: [variant('original', 1n), variant('trimmed', 9n)],
        })
      )
      learnedNearest.mockImplementation(async ({ phash }) =>
        phash === 9n ? [lnear(12, 'trace_moe', 2, 3)] : []
      )
      const r = await imageSearchService.searchByImage({ bytes }, deps())
      expect(findNearest).toHaveBeenCalledTimes(2)
      expect(learnedNearest).toHaveBeenCalledTimes(2)
      expect(r).toMatchObject({
        layer: 'hash',
        matchType: 'perceptual_match',
        hashMatch: {
          origin: 'learned',
          learnedSource: 'trace_moe',
          phashDistance: 2,
          dhashDistance: 3,
        },
      })
    })

    it('skips perceptual matching for low-information images but keeps exact', async () => {
      compute.mockResolvedValue(queryHashes({ lowInformation: true }))
      findNearest.mockResolvedValue([near(9, 0, 0)])
      const miss = await imageSearchService.searchByImage({ bytes }, deps())
      expect(findNearest).not.toHaveBeenCalled()
      expect(learnedNearest).not.toHaveBeenCalled()
      expect(miss.layer).toBe('none')
      findBySha256.mockResolvedValue([ref(5)])
      const hit = await imageSearchService.searchByImage({ bytes }, deps())
      expect(hit).toMatchObject({ layer: 'hash', matchType: 'exact_match' })
    })

    it('keeps the catalog answer when the learned lookup fails', async () => {
      findBySha256.mockResolvedValue([ref(5)])
      learnedSha.mockRejectedValue(new Error('learned down'))
      const r = await imageSearchService.searchByImage({ bytes }, deps())
      expect(r.layer).toBe('hash')
      expect(r.results.map((c) => c.malId)).toEqual([5])
    })
  })
})
