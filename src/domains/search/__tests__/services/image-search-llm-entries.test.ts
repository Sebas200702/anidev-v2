/**
 * Service-level tests of S23: a franchise-only LLM answer is the grouped
 * candidate list and is never auto-learned; a confident exact entry is.
 *
 * @module domains/search/__tests__/services/image-search-llm-entries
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

const BC = {
  malId: 34572,
  title: 'Black Clover',
  type: 'TV',
  year: 2017,
  season: 'fall',
  members: 1_900_000,
} as unknown as AnimeDB
const BC2 = {
  malId: 61967,
  title: 'Black Clover 2nd Season',
  type: 'TV',
  year: 2026,
  season: 'fall',
  members: 180_000,
} as unknown as AnimeDB

const llmAnswer = (over: Record<string, unknown>) => ({
  configured: true,
  confident: true,
  candidates: [
    {
      animeTitle: 'Black Clover',
      nativeTitle: null,
      characterName: null,
      confidence: 'high' as const,
    },
  ],
  hint: 'Black Clover',
  identification: {
    titleRomaji: 'Black Clover',
    titleEnglish: null,
    titleNative: null,
    seasonOrYear: null,
    confidence: 0.9,
    entryCertainty: 'franchise_only' as const,
    ...over,
  },
})

async function png(): Promise<Uint8Array> {
  const buf = await sharp({
    create: { width: 300, height: 600, channels: 3, background: '#336699' },
  })
    .png()
    .toBuffer()
  return new Uint8Array(buf)
}

describe('S23 LLM entry resolution through the service', () => {
  const llm = vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>()
  const record = vi.fn(async () => undefined)

  const deps = (): ImageSearchDeps => ({
    searchTraceMoe: async () => ({ topHit: null, confident: false, hits: [] }),
    searchAnimeTrace: async () => ({
      detections: [],
      confident: false,
      workTitles: [],
    }),
    searchWithVisionLlm: llm,
    findByAnilistIds: async () => [],
    findByTitles: async () => [BC],
    hydrate: async (rows) =>
      rows.map(
        (r) =>
          ({ malId: r.malId, title: r.title }) as unknown as AnimeSearchCard
      ),
    entries: {
      franchiseComponents: async () => [[34572, 61967]],
      findAnimeByMalIds: async () => [BC2],
      countCharacterMatches: async () => new Map(),
    },
    cacheGet: async () => null,
    cacheSet: async () => {},
    llmConfigured: true,
    hash: { computeQueryHashes: undefined },
    learned: {
      record: record as never,
      computeQueryHashes: async () => ({
        sha256: 'a'.repeat(64),
        lowInformation: false,
        variants: [{ label: 'original', phash: 1n, dhash: 2n }],
      }),
    } as never,
  })

  beforeEach(() => {
    llm.mockReset()
    record.mockClear()
  })

  it('franchise_only answers with grouped candidates and does not learn', async () => {
    llm.mockResolvedValue(llmAnswer({}))
    const result = await imageSearchService.searchByImage(
      { bytes: await png() },
      deps()
    )
    await new Promise((r) => setTimeout(r, 20))
    expect(result.layer).toBe('vision_llm')
    expect(result.confident).toBe(false)
    expect(result.candidateGroups).toHaveLength(1)
    expect(result.candidateGroups?.[0]?.results.map((c) => c.malId)).toEqual(
      expect.arrayContaining([34572, 61967])
    )
    expect(record).not.toHaveBeenCalled()
  })

  it('a confident exact entry is answered and learned', async () => {
    llm.mockResolvedValue(
      llmAnswer({
        entryCertainty: 'exact_entry',
        seasonNumber: 2,
        seasonOrYear: 'Winter 2026',
      })
    )
    const result = await imageSearchService.searchByImage(
      { bytes: await png() },
      deps()
    )
    await new Promise((r) => setTimeout(r, 20))
    expect(result.confident).toBe(true)
    expect(result.results[0]?.malId).toBe(61967)
    expect(result.candidateGroups).toBeUndefined()
    expect(record).toHaveBeenCalledTimes(1)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 61967, source: 'llm' })
    )
  })
})
