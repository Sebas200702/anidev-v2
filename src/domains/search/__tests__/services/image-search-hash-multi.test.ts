/**
 * Unit tests for the multi-anime answer of the hash layer (S19).
 *
 * @module domains/search/__tests__/services/image-search-hash-multi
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
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))
vi.mock('@search/services/image-search/normalize-image', () => ({
  normalizeImageInput: async (i: unknown) => i,
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

const members: Record<number, number> = { 1: 100, 2: 900, 3: 50, 4: 500, 5: 10 }
const row = (malId: number) =>
  ({ malId, title: `A${malId}`, members: members[malId] ?? 0 }) as AnimeDB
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
const hashes = {
  sha256: 'abc',
  variants: [{ label: 'original', phash: 1n, dhash: 2n }],
  lowInformation: false,
}
const ids = (r: { results: { malId: number }[] }) =>
  r.results.map((c) => c.malId)

describe('hash layer multi-anime answer (S19)', () => {
  const traceMoe = vi.fn()
  const animeTrace = vi.fn()
  const llm = vi.fn()
  const findBySha256 = vi.fn()
  const findNearest = vi.fn()
  const incrementHit = vi.fn()
  const groupByFranchise = vi.fn()
  const record = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    traceMoe.mockResolvedValue({ topHit: null, confident: false, hits: [] })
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
    findNearest.mockResolvedValue([])
    incrementHit.mockResolvedValue(undefined)
    groupByFranchise.mockImplementation(async (all: number[]) =>
      all.map((id) => [id])
    )
  })

  const deps = (): ImageSearchDeps => ({
    searchTraceMoe: traceMoe,
    searchAnimeTrace: animeTrace,
    searchWithVisionLlm: llm,
    findByAnilistIds: async () => [],
    findByTitles: async () => [],
    hydrate: async (rows: AnimeDB[]) => rows.map((r) => card(r.malId)),
    cacheGet: vi.fn(async () => null),
    cacheSet: vi.fn(),
    learned: { record: record as never },
    hash: {
      computeQueryHashes: vi.fn(async () => hashes) as never,
      learned: {
        findBySha256: async () => [],
        findNearest: async () => [],
        incrementHit,
      },
      findBySha256,
      findBySrc: vi.fn(async () => []),
      findNearest,
      findAnimeByMalIds: async (all) => all.map(row),
      groupByFranchise,
    },
  })
  const providersCalled = () =>
    traceMoe.mock.calls.length +
    animeTrace.mock.calls.length +
    llm.mock.calls.length

  it('answers with candidates and stops the cascade when two anime match', async () => {
    findNearest.mockResolvedValue([near(1, 2, 3), near(2, 4, 5)])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r).toMatchObject({
      layer: 'hash',
      confident: false,
      layersTried: ['hash'],
      matchType: 'perceptual_match',
    })
    expect(r.candidateGroups).toHaveLength(2)
    expect(ids(r).sort()).toEqual([1, 2])
    expect(providersCalled()).toBe(0)
    expect(incrementHit).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
    expect(imageSearchResultSchema.safeParse(r).error).toBeUndefined()
  })

  it('groups candidates by franchise and titles a group by its most popular anime', async () => {
    findNearest.mockResolvedValue([
      near(1, 1, 1),
      near(2, 2, 2),
      near(3, 3, 3),
      near(4, 4, 4),
    ])
    groupByFranchise.mockResolvedValue([
      [1, 2],
      [3, 4],
    ])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(groupByFranchise).toHaveBeenCalledTimes(1)
    expect(r.candidateGroups?.map((g) => [g.franchise, ids(g)])).toEqual([
      ['A2', [1, 2]],
      ['A4', [3, 4]],
    ])
    expect(ids(r)).toEqual([1, 2, 3, 4])
  })

  it('orders groups by best match, then popularity, and ties inside a group by popularity', async () => {
    findBySha256.mockResolvedValue([ref(1), ref(2), ref(3), ref(4)])
    groupByFranchise.mockResolvedValue([
      [1, 3],
      [2, 4],
    ])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.matchType).toBe('exact_match')
    // All exact: group [2,4] has members 900 > 100, so it goes first.
    expect(r.candidateGroups?.map(ids)).toEqual([
      [2, 4],
      [1, 3],
    ])

    findBySha256.mockResolvedValue([])
    findNearest.mockResolvedValue([near(1, 1, 1), near(2, 5, 5), near(3, 3, 3)])
    groupByFranchise.mockResolvedValue([[1], [2], [3]])
    const p = await imageSearchService.searchByImage({ bytes }, deps())
    expect(p.candidateGroups?.map(ids)).toEqual([[1], [3], [2]])
  })

  it('drops anime the franchise query excludes (adult) and stays single when one is left', async () => {
    findNearest.mockResolvedValue([near(1, 2, 3), near(2, 4, 5)])
    groupByFranchise.mockResolvedValue([[1]])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.candidateGroups).toBeUndefined()
    expect(r).toMatchObject({ confident: true, matchType: 'perceptual_match' })
    expect(ids(r)).toEqual([1])
  })

  it('keeps a single-anime answer byte-identical (no candidateGroups key)', async () => {
    findNearest.mockResolvedValue([near(9, 3, 4), near(9, 6, 9)])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(groupByFranchise).not.toHaveBeenCalled()
    expect(Object.keys(r).sort()).toEqual(
      [
        'confident',
        'detections',
        'feedbackToken',
        'hashMatch',
        'layer',
        'layersTried',
        'llmHint',
        'matchType',
        'results',
        'traceMoe',
      ].sort()
    )
    expect(r).toMatchObject({
      confident: true,
      hashMatch: {
        mediaType: 'poster',
        origin: 'catalog',
        phashDistance: 3,
        dhashDistance: 4,
      },
    })
  })

  it('still runs the cascade when nothing matches', async () => {
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('none')
    expect(r.candidateGroups).toBeUndefined()
    expect(traceMoe).toHaveBeenCalled()
  })
})
