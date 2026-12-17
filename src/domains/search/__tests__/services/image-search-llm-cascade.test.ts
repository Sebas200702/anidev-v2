/**
 * Unit tests for the S12 cascade: art-like inputs start the LLM right away and
 * AnimeTrace is opt-in.
 *
 * @module domains/search/__tests__/services/image-search-llm-cascade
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
    IMAGE_SEARCH_LLM_BASE_URL:
      'https://generativelanguage.googleapis.com/v1beta/openai',
    IMAGE_SEARCH_LLM_MODEL: 'gemini-3.5-flash-lite',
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

const emptyTrace = { topHit: null, confident: false, hits: [] }
const emptyAt = { detections: [], confident: false, workTitles: [] }
const llmHit = {
  configured: true,
  confident: true,
  candidates: [
    {
      animeTitle: 'L',
      nativeTitle: null,
      characterName: null,
      confidence: 'high' as const,
    },
  ],
  hint: 'L',
  identification: {
    titleRomaji: 'L',
    titleEnglish: null,
    titleNative: null,
    seasonOrYear: null,
    confidence: 0.9,
  },
}
const confidentTrace = {
  topHit: {
    anilistId: 1,
    episode: 1,
    from: 0,
    to: 1,
    similarity: 0.95,
    filename: '',
    videoUrl: '',
    imageUrl: '',
    isAdult: false,
  },
  confident: true,
}

async function png(width: number, height: number): Promise<Uint8Array> {
  const buf = await sharp({
    create: { width, height, channels: 3, background: '#336699' },
  })
    .png()
    .toBuffer()
  return new Uint8Array(buf)
}

describe('S12 cascade', () => {
  const trace = vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>()
  const at = vi.fn<NonNullable<ImageSearchDeps['searchAnimeTrace']>>()
  const llm = vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>()

  const deps = (extra: Partial<ImageSearchDeps> = {}): ImageSearchDeps => ({
    searchTraceMoe: trace,
    searchAnimeTrace: at,
    searchWithVisionLlm: llm,
    findByAnilistIds: async (ids) =>
      ids.map((id) => ({ malId: id }) as unknown as AnimeDB),
    findByTitles: async () => [{ malId: 9 } as unknown as AnimeDB],
    hydrate: async (rows) =>
      rows.map((r) => ({ malId: r.malId }) as unknown as AnimeSearchCard),
    entries: {
      franchiseComponents: async (ids) => [ids],
      findAnimeByMalIds: async () => [],
      countCharacterMatches: async () => new Map(),
    },
    cacheGet: async () => null,
    cacheSet: async () => {},
    llmConfigured: true,
    ...extra,
  })

  beforeEach(() => {
    for (const m of [trace, at, llm]) m.mockReset()
    trace.mockResolvedValue({ ...emptyTrace, hits: [] })
    at.mockResolvedValue(emptyAt)
    llm.mockResolvedValue(llmHit)
  })

  it('portrait input starts the LLM at once; AnimeTrace stays off by default', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: await png(300, 600) },
      deps()
    )
    expect(trace).not.toHaveBeenCalled()
    expect(at).not.toHaveBeenCalled()
    expect(llm).toHaveBeenCalledTimes(1)
    expect(result.layer).toBe('vision_llm')
    expect(result.layersTried).toEqual(['vision_llm'])
  })

  it('landscape input with a non-confident trace.moe starts the LLM at once', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: await png(600, 300) },
      deps()
    )
    expect(result.layersTried).toEqual(['trace_moe', 'vision_llm'])
    expect(at).not.toHaveBeenCalled()
  })

  it('a confident trace.moe never calls the LLM or AnimeTrace', async () => {
    trace.mockResolvedValue({
      ...confidentTrace,
      hits: [confidentTrace.topHit],
    })
    const result = await imageSearchService.searchByImage(
      { bytes: await png(600, 300) },
      deps({ animeTraceEnabled: true })
    )
    expect(result.layer).toBe('trace_moe')
    expect(llm).not.toHaveBeenCalled()
    expect(at).not.toHaveBeenCalled()
  })

  it('AnimeTrace runs next to the LLM when enabled', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: await png(300, 600) },
      deps({ animeTraceEnabled: true })
    )
    expect(at).toHaveBeenCalledTimes(1)
    expect(llm).toHaveBeenCalledTimes(1)
    expect(result.layersTried).toEqual(['vision_llm', 'animetrace'])
  })

  it('single-layer animetrace mode works while disabled', async () => {
    const result = await imageSearchService.searchByImage(
      { url: 'https://example.com/a.jpg', mode: 'animetrace' },
      deps()
    )
    expect(at).toHaveBeenCalledTimes(1)
    expect(result.layersTried).toEqual(['animetrace'])
  })

  it('does not start the LLM when it is not configured', async () => {
    await imageSearchService.searchByImage(
      { bytes: await png(300, 600) },
      deps({ llmConfigured: false })
    )
    expect(llm).not.toHaveBeenCalled()
  })

  it('uses the env budget when deps.budgetMs is absent', async () => {
    const mod = await import('@config/env')
    ;(mod.env as Record<string, unknown>).IMAGE_SEARCH_BUDGET_MS = 1_000
    // Budget 1000 < LLM_MIN_REMAINING_MS (2500): the LLM must be skipped.
    await imageSearchService.searchByImage(
      { bytes: await png(300, 600) },
      deps()
    )
    expect(llm).not.toHaveBeenCalled()
    delete (mod.env as Record<string, unknown>).IMAGE_SEARCH_BUDGET_MS
  })
})
