/**
 * Unit tests for the 3-layer image search cascade orchestrator service.
 *
 * @module domains/search/__tests__/services/image-search-service
 */

import type { AnimeDB } from '@anime/types'
import { imageSearchResultSchema } from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    APP_BASE_URL: 'http://localhost:4321',
    TRACE_MOE_API_KEY: undefined,
    TRACE_MOE_BASE_URL: 'https://api.trace.moe',
    ANIMETRACE_BASE_URL: 'https://api.animetrace.com',
    IMAGE_SEARCH_LLM_API_KEY: undefined,
    IMAGE_SEARCH_LLM_BASE_URL:
      'https://generativelanguage.googleapis.com/v1beta/openai',
    IMAGE_SEARCH_LLM_MODEL: 'gemini-2.5-flash',
  },
}))

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

vi.mock('@utils/logger-util', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

function makeFakeRow(malId: number, title: string): AnimeDB {
  return { malId, title } as unknown as AnimeDB
}

function makeFakeCard(malId: number, title: string): AnimeSearchCard {
  return {
    malId,
    title,
    year: 1998,
    status: 'Finished Airing',
    score: 8.75,
    type: 'TV',
    imageUrl: `/media/anime/${malId}/poster`,
    smallImageUrl: `/media/anime/${malId}/poster?size=small`,
    altImageText: title,
    titleEnglish: title,
    season: 'Spring',
    episodes: 26,
    rank: 42,
    studio: 'Sunrise',
  }
}

const queryHashes = async () => ({
  sha256: 'x',
  variants: [{ label: 'original' as const, phash: 0n, dhash: 0n }],
  lowInformation: false,
})

describe('imageSearchService.searchByImage', () => {
  const input = { url: 'https://example.com/frame.jpg' }

  let searchTraceMoeMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>
  >
  let searchAnimeTraceMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['searchAnimeTrace']>>
  >
  let searchWithVisionLlmMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>
  >
  let findByAnilistIdsMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['findByAnilistIds']>>
  >
  let findByTitlesMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['findByTitles']>>
  >
  let hydrateMock: ReturnType<
    typeof vi.fn<NonNullable<ImageSearchDeps['hydrate']>>
  >

  const cacheGetMock = vi.fn()
  const cacheSetMock = vi.fn()

  beforeEach(() => {
    cacheGetMock.mockReset()
    cacheSetMock.mockReset()
    searchTraceMoeMock = vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>()
    searchAnimeTraceMock =
      vi.fn<NonNullable<ImageSearchDeps['searchAnimeTrace']>>()
    searchWithVisionLlmMock =
      vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>()
    findByAnilistIdsMock =
      vi.fn<NonNullable<ImageSearchDeps['findByAnilistIds']>>()
    findByTitlesMock = vi.fn<NonNullable<ImageSearchDeps['findByTitles']>>()
    hydrateMock = vi.fn<NonNullable<ImageSearchDeps['hydrate']>>(
      async (rows: AnimeDB[]) => rows.map((r) => makeFakeCard(r.malId, r.title))
    )
  })

  function getDeps(): ImageSearchDeps {
    return {
      searchTraceMoe: searchTraceMoeMock,
      searchAnimeTrace: searchAnimeTraceMock,
      searchWithVisionLlm: searchWithVisionLlmMock,
      findByAnilistIds: findByAnilistIdsMock,
      findByTitles: findByTitlesMock,
      hydrate: hydrateMock,
      cacheGet: cacheGetMock,
      cacheSet: cacheSetMock,
      animeTraceEnabled: true,
      learned: { record: async () => {}, computeQueryHashes: queryHashes },
      hash: {
        computeQueryHashes: queryHashes,
        learned: {
          findBySha256: async () => [],
          findNearest: async () => [],
          incrementHit: async () => {},
        },
        findBySha256: async () => [],
        findBySrc: async () => [],
        findNearest: async () => [],
      },
    }
  }

  const emptyTrace = { topHit: null, confident: false, hits: [] }
  const emptyAt = { detections: [], confident: false, workTitles: [] }
  const llmMiss = {
    configured: false,
    confident: false,
    candidates: [],
    hint: null,
  }
  const hitFor = (anilistId: number, similarity = 0.95) => ({
    anilistId,
    episode: 1,
    from: 0,
    to: 1,
    similarity,
    filename: 'x.mkv',
    videoUrl: '',
    imageUrl: '',
    isAdult: false,
  })

  it('returns at once on a confident trace_moe without calling animetrace or vision_llm', async () => {
    const topHit = {
      anilistId: 1,
      episode: 5,
      from: 120.5,
      to: 122.0,
      similarity: 0.94,
      filename: 'cowboy-bebop-05.mkv',
      videoUrl: 'https://api.trace.moe/video/1',
      imageUrl: 'https://api.trace.moe/image/1',
      isAdult: false,
    }
    searchTraceMoeMock.mockResolvedValue({
      topHit,
      confident: true,
      hits: [topHit],
    })
    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: [],
    })
    findByAnilistIdsMock.mockResolvedValue([makeFakeRow(1, 'Cowboy Bebop')])

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('trace_moe')
    expect(result.confident).toBe(true)
    expect(result.layersTried).toEqual(['trace_moe'])
    expect(searchAnimeTraceMock).not.toHaveBeenCalled()
    expect(result.results).toHaveLength(1)
    expect(result.results[0]?.malId).toBe(1)
    expect(result.traceMoe?.anilistId).toBe(1)
    expect(result.detections).toEqual([])
    expect(result.llmHint).toBeNull()

    expect(findByAnilistIdsMock).toHaveBeenCalledWith([1])
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })

  it('falls through low-similarity trace_moe to confident animetrace without calling vision_llm', async () => {
    const lowHit = {
      anilistId: 99,
      episode: 1,
      from: 10,
      to: 12,
      similarity: 0.62,
      filename: 'noise.mkv',
      videoUrl: '',
      imageUrl: '',
      isAdult: false,
    }
    searchTraceMoeMock.mockResolvedValue({
      topHit: lowHit,
      confident: false,
      hits: [lowHit],
    })
    const detections = [
      {
        box: [0.1, 0.2, 0.5, 0.8],
        notConfident: false,
        characters: [{ work: '葬送のフリーレン', character: 'フリーレン' }],
      },
    ]
    searchAnimeTraceMock.mockResolvedValue({
      detections,
      confident: true,
      workTitles: ['葬送のフリーレン'],
    })
    findByTitlesMock.mockResolvedValue([
      makeFakeRow(52991, 'Sousou no Frieren'),
    ])

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('animetrace')
    expect(result.confident).toBe(true)
    expect(result.layersTried).toEqual(['trace_moe', 'animetrace'])
    expect(result.results).toHaveLength(1)
    expect(result.results[0]?.malId).toBe(52991)
    expect(result.detections).toEqual(detections)
    expect(result.llmHint).toBeNull()

    expect(findByAnilistIdsMock).not.toHaveBeenCalled()
    expect(findByTitlesMock).toHaveBeenCalledWith(['葬送のフリーレン'])
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })

  it('falls through trace_moe and animetrace to vision_llm when configured', async () => {
    searchTraceMoeMock.mockResolvedValue({
      topHit: null,
      confident: false,
      hits: [],
    })
    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: [],
    })
    searchWithVisionLlmMock.mockResolvedValue({
      configured: true,
      confident: true,
      candidates: [
        {
          animeTitle: 'Steins;Gate',
          nativeTitle: 'シュタインズ・ゲート',
          characterName: null,
          confidence: 'high',
        },
      ],
      hint: 'Steins;Gate',
      identification: {
        titleRomaji: 'Steins;Gate',
        titleEnglish: 'Steins;Gate',
        titleNative: 'シュタインズ・ゲート',
        seasonOrYear: null,
        confidence: 0.95,
      },
    })
    findByTitlesMock.mockResolvedValue([makeFakeRow(9253, 'Steins;Gate')])

    const result = await imageSearchService.searchByImage(input, {
      ...getDeps(),
      llmConfigured: true,
    })

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('vision_llm')
    expect(result.confident).toBe(true)
    expect(result.layersTried).toEqual([
      'trace_moe',
      'vision_llm',
      'animetrace',
    ])
    expect(result.results).toHaveLength(1)
    expect(result.results[0]?.malId).toBe(9253)
    expect(result.llmHint).toEqual({
      animeTitle: 'Steins;Gate',
      nativeTitle: 'シュタインズ・ゲート',
      characterName: null,
    })
    expect(findByTitlesMock).toHaveBeenCalledWith(['シュタインズ・ゲート'])
  })

  it('runs only animetrace when mode is animetrace', async () => {
    const detections = [
      {
        box: [0, 0, 1, 1],
        notConfident: false,
        characters: [{ work: 'ぼっち・ざ・ろっく！', character: '後藤ひとり' }],
      },
    ]
    searchAnimeTraceMock.mockResolvedValue({
      detections,
      confident: true,
      workTitles: ['ぼっち・ざ・ろっく！'],
    })
    findByTitlesMock.mockResolvedValue([makeFakeRow(47917, 'Bocchi the Rock!')])

    const result = await imageSearchService.searchByImage(
      { ...input, mode: 'animetrace' },
      getDeps()
    )

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('animetrace')
    expect(result.confident).toBe(true)
    expect(result.layersTried).toEqual(['animetrace'])
    expect(result.results[0]?.malId).toBe(47917)
    expect(searchTraceMoeMock).not.toHaveBeenCalled()
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })

  it('returns best-effort confident: false fallback from trace_moe (0.75..0.87) when later layers miss', async () => {
    const midHit = {
      anilistId: 21,
      episode: '3',
      from: 40,
      to: 42,
      similarity: 0.81,
      filename: 'one-piece-03.mkv',
      videoUrl: '',
      imageUrl: '',
      isAdult: false,
    }
    searchTraceMoeMock.mockResolvedValue({
      topHit: midHit,
      confident: false,
      hits: [midHit],
    })
    findByAnilistIdsMock.mockResolvedValue([makeFakeRow(21, 'One Piece')])

    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: [],
    })
    searchWithVisionLlmMock.mockResolvedValue({
      configured: false,
      confident: false,
      candidates: [],
      hint: null,
    })

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('trace_moe')
    expect(result.confident).toBe(false)
    expect(result.layersTried).toEqual(['trace_moe', 'animetrace'])
    expect(result.results).toHaveLength(1)
    expect(result.results[0]?.malId).toBe(21)
    expect(result.traceMoe?.episode).toBe(3)
    expect(result.traceMoe?.videoUrl).toBeNull()
  })

  it('returns layer: none when all layers miss', async () => {
    searchTraceMoeMock.mockResolvedValue({
      topHit: null,
      confident: false,
      hits: [],
    })
    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: [],
    })
    searchWithVisionLlmMock.mockResolvedValue({
      configured: false,
      confident: false,
      candidates: [],
      hint: null,
    })

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('none')
    expect(result.confident).toBe(false)
    expect(result.layersTried).toEqual(['trace_moe', 'animetrace'])
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
    expect(result.results).toEqual([])
    expect(result.traceMoe).toBeNull()
    expect(result.detections).toEqual([])
    expect(result.llmHint).toBeNull()
  })

  it('does not call vision_llm when a free layer is confident', async () => {
    searchTraceMoeMock.mockResolvedValue(emptyTrace)
    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: true,
      workTitles: ['x'],
    })
    findByTitlesMock.mockResolvedValue([makeFakeRow(5, 'Five')])

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(result.layer).toBe('animetrace')
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })

  it('calls vision_llm when no free layer is confident', async () => {
    searchTraceMoeMock.mockResolvedValue(emptyTrace)
    searchAnimeTraceMock.mockResolvedValue(emptyAt)
    searchWithVisionLlmMock.mockResolvedValue(llmMiss)

    await imageSearchService.searchByImage(input, {
      ...getDeps(),
      llmConfigured: true,
    })

    expect(searchWithVisionLlmMock).toHaveBeenCalledTimes(1)
  })

  it('returns a cache hit without calling any provider', async () => {
    const cached = {
      layer: 'trace_moe' as const,
      confident: true,
      layersTried: ['trace_moe' as const],
      results: [makeFakeCard(7, 'Seven')],
      traceMoe: null,
      detections: [],
      llmHint: null,
    }
    cacheGetMock.mockResolvedValue(cached)

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(result).toEqual(cached)
    expect(cacheGetMock.mock.calls[0]?.[0]).toMatch(
      /^image-search:v2:auto:[0-9a-f]{64}$/
    )
    expect(searchTraceMoeMock).not.toHaveBeenCalled()
    expect(searchAnimeTraceMock).not.toHaveBeenCalled()
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })

  it('caches matches for 24 h, empty results for 10 min, and ignores cache errors', async () => {
    cacheGetMock.mockRejectedValue(new Error('down'))
    cacheSetMock.mockRejectedValue(new Error('down'))
    searchTraceMoeMock.mockResolvedValue({
      topHit: hitFor(1),
      confident: true,
      hits: [hitFor(1)],
    })
    searchAnimeTraceMock.mockResolvedValue(emptyAt)
    findByAnilistIdsMock.mockResolvedValue([makeFakeRow(1, 'One')])

    const result = await imageSearchService.searchByImage(input, getDeps())
    expect(result.results).toHaveLength(1)
    expect(cacheSetMock).toHaveBeenCalledTimes(1)
    expect(cacheSetMock.mock.calls[0]?.[2]).toEqual({ ttlSeconds: 86_400 })

    cacheSetMock.mockClear()
    searchTraceMoeMock.mockResolvedValue(emptyTrace)
    searchWithVisionLlmMock.mockResolvedValue(llmMiss)
    const miss = await imageSearchService.searchByImage(input, getDeps())
    expect(miss.layer).toBe('none')
    expect(cacheSetMock).toHaveBeenCalledTimes(1)
    expect(cacheSetMock.mock.calls[0]?.[2]).toEqual({ ttlSeconds: 600 })
  })

  it('ranks a title confirmed by two layers first and marks it confident', async () => {
    searchTraceMoeMock.mockResolvedValue({
      topHit: hitFor(1, 0.8),
      confident: false,
      hits: [hitFor(1, 0.8), hitFor(2, 0.8)],
    })
    searchAnimeTraceMock.mockResolvedValue({
      detections: [],
      confident: false,
      workTitles: ['t'],
    })
    findByAnilistIdsMock.mockResolvedValue([
      makeFakeRow(10, 'Ten'),
      makeFakeRow(20, 'Twenty'),
    ])
    findByTitlesMock.mockResolvedValue([
      makeFakeRow(30, 'Thirty'),
      makeFakeRow(20, 'Twenty'),
    ])

    const result = await imageSearchService.searchByImage(input, getDeps())

    expect(result.confident).toBe(true)
    expect(result.layer).toBe('trace_moe')
    expect(result.results.map((c) => c.malId)).toEqual([20, 10, 30])
    expect(searchWithVisionLlmMock).not.toHaveBeenCalled()
  })
})
