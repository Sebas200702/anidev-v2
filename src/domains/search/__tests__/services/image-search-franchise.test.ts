/**
 * Franchise-first answer (S25): the block builder and its wiring in the
 * grouped LLM answer, the single-franchise hash answer and exact sequels.
 *
 * @module domains/search/__tests__/services/image-search-franchise
 */

import type { AnimeDB } from '@anime/types'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    APP_BASE_URL: 'http://localhost:4321',
    TRACE_MOE_BASE_URL: 'https://api.trace.moe',
    ANIMETRACE_BASE_URL: 'https://api.animetrace.com',
  },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)
const { buildFranchise } = await import(
  '@search/services/image-search/franchise-block'
)

const row = (
  malId: number,
  title: string,
  type: string,
  airedFrom: string | null,
  year: number | null,
  members = 1000
) =>
  ({
    malId,
    title,
    type,
    airedFrom: airedFrom ? new Date(airedFrom) : null,
    year,
    season: 'fall',
    episodes: 12,
    members,
  }) as unknown as AnimeDB

const MOVIE = row(2, 'BC Movie', 'Movie', '2023-06-16', 2023)
const S2 = row(3, 'BC 2nd Season', 'TV', '2026-10-01', 2026)
const S1 = row(1, 'BC', 'TV', '2017-10-03', 2017, 5000)
const SPECIAL = row(4, 'BC Recap', 'Special', '2016-01-01', 2016)
const OVA = row(5, 'BC OVA', 'OVA', '2018-01-01', 2018)
const ONA = row(6, 'BC ONA', 'ONA', '2019-01-01', 2019)
const MUSIC = row(7, 'BC Song', 'Music', '2017-05-01', 2017)
const PV = row(8, 'BC PV', 'PV', '2017-01-01', 2017)
const CM = row(9, 'BC CM', 'CM', '2017-02-01', 2017)
const ALL = [MOVIE, S2, S1, SPECIAL, OVA, ONA, MUSIC, PV, CM]

const card = (r: AnimeDB) =>
  ({
    malId: r.malId,
    title: r.title,
    type: r.type,
  }) as unknown as AnimeSearchCard
const providers = (components: number[][] = [[1, 2, 3, 4]]) => ({
  franchiseComponents: vi.fn(async () => components),
  findAnimeByMalIds: vi.fn(async (ids: number[]) =>
    ALL.filter((r) => ids.includes(r.malId))
  ),
  hydrate: vi.fn(async (rows: AnimeDB[]) => rows.map(card)),
})

describe('buildFranchise', () => {
  it('starts at the earliest TV entry and lists the watch order by air date', async () => {
    const f = await buildFranchise(
      { seeds: [3], name: 'Black Clover', probableId: 3 },
      providers()
    )
    expect(f?.primary.malId).toBe(1)
    expect(f?.name).toBe('Black Clover')
    expect(f?.watchOrder.map((e) => e.malId)).toEqual([1, 2, 3])
    expect(f?.watchOrder.filter((e) => e.probable).map((e) => e.malId)).toEqual(
      [3]
    )
    expect(f?.imageEntry).toEqual({ malId: 3, confident: false })
  })

  it('lists only TV, Movie, OVA and ONA entries in the watch order', async () => {
    const f = await buildFranchise(
      { seeds: [1] },
      providers([[1, 2, 3, 4, 5, 6, 7, 8, 9]])
    )
    expect(f?.watchOrder.map((e) => e.type)).toEqual([
      'TV',
      'OVA',
      'ONA',
      'Movie',
      'TV',
    ])
  })

  it('falls back to every entry when fewer than 2 are TV/Movie/OVA/ONA', async () => {
    const f = await buildFranchise({ seeds: [1] }, providers([[1, 4, 7, 8]]))
    expect(f?.watchOrder.map((e) => e.malId)).toEqual([4, 8, 7, 1])
    const g = await buildFranchise({ seeds: [4] }, providers([[4, 7, 8, 9]]))
    expect(g?.watchOrder).toHaveLength(4)
  })

  it('keeps a probable entry even when its type is filtered out', async () => {
    const f = await buildFranchise(
      { seeds: [1], probableId: 4 },
      providers([[1, 2, 3, 4]])
    )
    expect(f?.watchOrder.map((e) => e.malId)).toContain(4)
  })

  it('falls back to the earliest entry when no TV entry exists', async () => {
    const p = providers([[2, 4]])
    const f = await buildFranchise({ seeds: [2] }, p)
    expect(f?.primary.malId).toBe(4)
    expect(f?.name).toBe('BC Recap')
    expect(f?.imageEntry).toBeNull()
  })

  it('falls back to year + season when aired_from is missing', async () => {
    const noDate = [
      row(1, 'A', 'TV', null, 2020),
      row(2, 'B', 'TV', null, 2018),
    ]
    const f = await buildFranchise(
      { seeds: [1] },
      {
        ...providers([[1, 2]]),
        findAnimeByMalIds: async () => noDate,
      }
    )
    expect(f?.primary.malId).toBe(2)
  })

  it('is absent for a single-entry franchise and on a failed lookup', async () => {
    expect(await buildFranchise({ seeds: [1] }, providers([[1]]))).toBeNull()
    const broken = {
      ...providers(),
      franchiseComponents: async () => {
        throw new Error('db down')
      },
    }
    expect(await buildFranchise({ seeds: [1] }, broken)).toBeNull()
  })

  it('an exact answer gets a block only when it is not the starting point', async () => {
    const p = providers()
    expect(
      await buildFranchise({ seeds: [1], probableId: 1, exact: true }, p)
    ).toBeNull()
    const sequel = await buildFranchise(
      { seeds: [3], probableId: 3, exact: true },
      p
    )
    expect(sequel?.primary.malId).toBe(1)
    expect(sequel?.imageEntry).toEqual({ malId: 3, confident: true })
  })
})

const hit = {
  anilistId: 9,
  episode: 1,
  from: 0,
  to: 1,
  similarity: 0.99,
  filename: '',
  videoUrl: '',
  imageUrl: '',
  isAdult: false,
}
const confidentTrace = { topHit: hit, confident: true, hits: [hit] }

async function png(landscape = false): Promise<Uint8Array> {
  const buf = await sharp({
    create: {
      width: landscape ? 600 : 300,
      height: landscape ? 300 : 600,
      channels: 3,
      background: '#336699',
    },
  })
    .png()
    .toBuffer()
  return new Uint8Array(buf)
}

describe('franchise block through the service', () => {
  const llm = vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>()
  const trace = vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>()
  const findNearest = vi.fn()

  const deps = (): ImageSearchDeps => ({
    searchTraceMoe: trace,
    searchAnimeTrace: async () => ({
      detections: [],
      confident: false,
      workTitles: [],
    }),
    searchWithVisionLlm: llm,
    findByAnilistIds: async () => [S2],
    findByTitles: async () => [S1],
    hydrate: async (rows) => rows.map(card),
    entries: {
      franchiseComponents: async () => [[1, 2, 3, 4]],
      findAnimeByMalIds: async (ids) =>
        ALL.filter((r) => ids.includes(r.malId)),
      countCharacterMatches: async () => new Map(),
    },
    cacheGet: async () => null,
    cacheSet: async () => {},
    llmConfigured: true,
    hash: {
      findNearest,
      findBySha256: async () => [],
      findBySrc: async () => [],
      learned: {
        findBySha256: async () => [],
        findNearest: async () => [],
        incrementHit: async () => {},
      },
      computeQueryHashes: async () => ({
        sha256: 'a'.repeat(64),
        lowInformation: false,
        variants: [{ label: 'original', phash: 1n, dhash: 2n }],
      }),
      findAnimeByMalIds: async (ids) =>
        ALL.filter((r) => ids.includes(r.malId)),
      groupByFranchise: async () => [[1, 3]],
      franchiseComponents: async () => [[1, 2, 3, 4]],
    },
    learned: { record: vi.fn(async () => undefined) as never },
  })

  beforeEach(() => {
    llm.mockReset()
    trace.mockReset()
    trace.mockResolvedValue({ topHit: null, confident: false, hits: [] })
    findNearest.mockReset()
    findNearest.mockResolvedValue([])
  })

  it('a franchise-only LLM answer carries the franchise block', async () => {
    llm.mockResolvedValue({
      configured: true,
      confident: true,
      candidates: [],
      hint: 'BC',
      identification: {
        titleRomaji: 'BC',
        titleEnglish: null,
        titleNative: null,
        seasonOrYear: null,
        confidence: 0.9,
        entryCertainty: 'franchise_only',
      },
    } as never)
    const r = await imageSearchService.searchByImage(
      { bytes: await png() },
      deps()
    )
    expect(r.confident).toBe(false)
    expect(r.franchise?.primary.malId).toBe(1)
    expect(r.franchise?.name).toBe('BC')
    expect(r.franchise?.watchOrder.map((e) => e.malId)).toEqual([1, 2, 3])
    expect(r.franchise?.watchOrder.some((e) => e.probable)).toBe(false)
    expect(r.franchise?.imageEntry).toBeNull()
    expect(r.candidateGroups).toBeDefined()
  })

  it('several hash matches in one franchise carry the block', async () => {
    findNearest.mockResolvedValue([
      {
        mediaId: 1,
        animeId: 1,
        mediaType: 'poster',
        phashDistance: 2,
        dhashDistance: 3,
      },
      {
        mediaId: 2,
        animeId: 3,
        mediaType: 'poster',
        phashDistance: 4,
        dhashDistance: 5,
      },
    ])
    const r = await imageSearchService.searchByImage(
      { bytes: await png() },
      deps()
    )
    expect(r.layer).toBe('hash')
    expect(r.confident).toBe(false)
    expect(r.franchise?.primary.malId).toBe(1)
    expect(r.franchise?.imageEntry).toEqual({ malId: 1, confident: false })
    expect(r.franchise?.watchOrder.map((e) => e.malId)).toEqual([1, 2, 3])
  })

  it('hash matches that tie leave the probable entry unset', async () => {
    findNearest.mockResolvedValue([
      {
        mediaId: 1,
        animeId: 1,
        mediaType: 'poster',
        phashDistance: 2,
        dhashDistance: 3,
      },
      {
        mediaId: 2,
        animeId: 3,
        mediaType: 'poster',
        phashDistance: 3,
        dhashDistance: 3,
      },
    ])
    const r = await imageSearchService.searchByImage(
      { bytes: await png() },
      deps()
    )
    expect(r.franchise?.imageEntry).toBeNull()
    expect(r.franchise?.watchOrder.some((e) => e.probable)).toBe(false)
  })

  it('an exact sequel answer carries the franchise line', async () => {
    trace.mockResolvedValue(confidentTrace)
    const r = await imageSearchService.searchByImage(
      { bytes: await png(true) },
      deps()
    )
    expect(r.confident).toBe(true)
    expect(r.results[0]?.malId).toBe(3)
    expect(r.franchise?.primary.malId).toBe(1)
    expect(r.franchise?.imageEntry).toEqual({ malId: 3, confident: true })
  })

  it('an exact first entry has no franchise field', async () => {
    trace.mockResolvedValue(confidentTrace)
    const r = await imageSearchService.searchByImage(
      { bytes: await png(true) },
      { ...deps(), findByAnilistIds: async () => [S1] }
    )
    expect(r.results[0]?.malId).toBe(1)
    expect('franchise' in r).toBe(false)
  })
})
