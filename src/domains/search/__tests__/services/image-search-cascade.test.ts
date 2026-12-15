/**
 * Unit tests for the S8 budgeted, hedged cascade (fake timers).
 *
 * @module domains/search/__tests__/services/image-search-cascade
 */

import type { AnimeDB } from '@anime/types'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

const card = (malId: number): AnimeSearchCard =>
  ({ malId, title: `T${malId}` }) as unknown as AnimeSearchCard
const hit = (anilistId: number, similarity: number) => ({
  anilistId,
  episode: 1,
  from: 0,
  to: 1,
  similarity,
  filename: '',
  videoUrl: '',
  imageUrl: '',
  isAdult: false,
})
const confidentTrace = {
  topHit: hit(1, 0.95),
  confident: true,
  hits: [hit(1, 0.95)],
}
const emptyTrace = { topHit: null, confident: false, hits: [] }
const emptyAt = { detections: [], confident: false, workTitles: [] }
const confidentAt = { detections: [], confident: true, workTitles: ['x'] }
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
const never = <T>() => new Promise<T>(() => {})

async function png(width: number, height: number): Promise<Uint8Array> {
  const buf = await sharp({
    create: { width, height, channels: 3, background: '#336699' },
  })
    .png()
    .toBuffer()
  return new Uint8Array(buf)
}

const queryHashes = async () => ({
  sha256: 'x',
  variants: [{ label: 'original' as const, phash: 0n, dhash: 0n }],
  lowInformation: false,
})

describe('imageSearchService cascade budget (S8)', () => {
  const url = { url: 'https://example.com/a.jpg' }
  const trace = vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>()
  const at = vi.fn<NonNullable<ImageSearchDeps['searchAnimeTrace']>>()
  const llm = vi.fn<NonNullable<ImageSearchDeps['searchWithVisionLlm']>>()
  const cacheGet = vi.fn()
  const cacheSet = vi.fn()

  const deps = (extra: Partial<ImageSearchDeps> = {}): ImageSearchDeps => ({
    searchTraceMoe: trace,
    searchAnimeTrace: at,
    searchWithVisionLlm: llm,
    findByAnilistIds: async (ids) =>
      ids.map((id) => ({ malId: id }) as unknown as AnimeDB),
    findByTitles: async () => [{ malId: 9 } as unknown as AnimeDB],
    hydrate: async (rows) => rows.map((r) => card(r.malId)),
    cacheGet,
    cacheSet,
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
    ...extra,
  })

  beforeEach(() => {
    vi.useFakeTimers()
    for (const m of [trace, at, llm, cacheGet, cacheSet]) m.mockReset()
    cacheGet.mockResolvedValue(null)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('confident trace.moe never calls animetrace or the LLM', async () => {
    trace.mockResolvedValue(confidentTrace)
    const result = await imageSearchService.searchByImage(
      url,
      deps({ llmConfigured: true })
    )
    expect(result.layer).toBe('trace_moe')
    expect(at).not.toHaveBeenCalled()
    expect(llm).not.toHaveBeenCalled()
  })

  it('starts animetrace at the hedge delay when trace.moe is slow', async () => {
    trace.mockImplementation(() => never())
    at.mockResolvedValue(emptyAt)
    const pending = imageSearchService.searchByImage(url, deps())
    await vi.advanceTimersByTimeAsync(1_499)
    expect(at).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(at).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(5_000)
    const result = await pending
    expect(result.layersTried).toEqual(['trace_moe', 'animetrace'])
  })

  it('returns at once when trace.moe turns confident after the hedge started', async () => {
    let release: (v: typeof confidentTrace) => void = () => {}
    trace.mockImplementation(
      () =>
        new Promise((r) => {
          release = r
        })
    )
    let atSignal: AbortSignal | undefined
    at.mockImplementation((_in, d) => {
      atSignal = d?.signal
      return never()
    })
    const pending = imageSearchService.searchByImage(url, deps())
    await vi.advanceTimersByTimeAsync(1_500)
    release(confidentTrace)
    const result = await pending
    expect(result.layer).toBe('trace_moe')
    expect(atSignal?.aborted).toBe(true)
  })

  it('starts animetrace immediately when trace.moe is not confident', async () => {
    trace.mockResolvedValue(emptyTrace)
    at.mockResolvedValue(confidentAt)
    const result = await imageSearchService.searchByImage(url, deps())
    expect(at).toHaveBeenCalledTimes(1)
    expect(result.layer).toBe('animetrace')
  })

  it('starts animetrace immediately when trace.moe fails', async () => {
    trace.mockRejectedValue(new Error('boom'))
    at.mockResolvedValue(confidentAt)
    const result = await imageSearchService.searchByImage(url, deps())
    expect(result.layer).toBe('animetrace')
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('skips trace.moe for portrait images but not for landscape or URLs', async () => {
    at.mockResolvedValue(confidentAt)
    trace.mockResolvedValue(emptyTrace)

    const portrait = await imageSearchService.searchByImage(
      { bytes: await png(300, 600) },
      deps()
    )
    expect(trace).not.toHaveBeenCalled()
    expect(portrait.layersTried).toEqual(['animetrace'])

    await imageSearchService.searchByImage(
      { bytes: await png(600, 300) },
      deps()
    )
    expect(trace).toHaveBeenCalledTimes(1)

    trace.mockClear()
    await imageSearchService.searchByImage(url, deps())
    expect(trace).toHaveBeenCalledTimes(1)
  })

  it('resolves at the 5 s deadline with best-so-far when providers hang', async () => {
    let traceSignal: AbortSignal | undefined
    trace.mockImplementation((_in, d) => {
      traceSignal = d?.signal
      return never()
    })
    at.mockImplementation(() => never())
    let settled = false
    const pending = imageSearchService
      .searchByImage(url, deps({ llmConfigured: true }))
      .then((r) => {
        settled = true
        return r
      })
    await vi.advanceTimersByTimeAsync(4_999)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    const result = await pending
    expect(result.layer).toBe('none')
    expect(traceSignal?.aborted).toBe(true)
    // S12: the hedge at 1.5 s starts the LLM (3.5 s remain), nothing after.
    expect(llm).toHaveBeenCalledTimes(1)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('keeps what finished before the deadline', async () => {
    trace.mockImplementation(() => never())
    at.mockResolvedValue({ ...confidentAt, confident: false })
    const pending = imageSearchService.searchByImage(url, deps())
    await vi.advanceTimersByTimeAsync(5_000)
    const result = await pending
    expect(result.layer).toBe('animetrace')
    expect(result.confident).toBe(false)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  describe('LLM gating', () => {
    beforeEach(() => {
      trace.mockResolvedValue(emptyTrace)
      at.mockResolvedValue(emptyAt)
      llm.mockResolvedValue(llmHit)
    })

    it('is skipped when not configured', async () => {
      const result = await imageSearchService.searchByImage(
        url,
        deps({ llmConfigured: false })
      )
      expect(llm).not.toHaveBeenCalled()
      expect(result.layersTried).toEqual(['trace_moe', 'animetrace'])
    })

    it('does not wait for a confident AnimeTrace (S12)', async () => {
      at.mockResolvedValue(confidentAt)
      await imageSearchService.searchByImage(url, deps({ llmConfigured: true }))
      expect(llm).toHaveBeenCalledTimes(1)
    })

    it('is skipped when less than 2.5 s remain', async () => {
      trace.mockImplementation(
        () => new Promise((r) => setTimeout(() => r(emptyTrace), 2_600))
      )
      const pending = imageSearchService.searchByImage(
        url,
        deps({ llmConfigured: true, budgetMs: 3_900 })
      )
      await vi.advanceTimersByTimeAsync(2_600)
      await pending
      expect(llm).not.toHaveBeenCalled()
    })

    it('is called when configured, nothing is confident and budget remains', async () => {
      const result = await imageSearchService.searchByImage(
        url,
        deps({ llmConfigured: true })
      )
      expect(llm).toHaveBeenCalledTimes(1)
      expect(llm.mock.calls[0]?.[1]?.signal).toBeDefined()
      expect(result.layer).toBe('vision_llm')
      expect(result.layersTried).toEqual([
        'trace_moe',
        'vision_llm',
        'animetrace',
      ])
    })

    it('single-layer vision_llm mode still runs it', async () => {
      await imageSearchService.searchByImage(
        { ...url, mode: 'vision_llm' },
        deps()
      )
      expect(llm).toHaveBeenCalledTimes(1)
      expect(trace).not.toHaveBeenCalled()
    })
  })

  describe('result cache', () => {
    it('caches an empty clean result for 10 minutes', async () => {
      trace.mockResolvedValue(emptyTrace)
      at.mockResolvedValue(emptyAt)
      await imageSearchService.searchByImage(url, deps())
      expect(cacheSet).toHaveBeenCalledTimes(1)
      expect(cacheSet.mock.calls[0]?.[2]).toEqual({ ttlSeconds: 600 })
    })

    it('does not cache when a called layer reported an error', async () => {
      trace.mockResolvedValue({ ...emptyTrace, error: 'trace.moe HTTP 503' })
      at.mockResolvedValue(emptyAt)
      await imageSearchService.searchByImage(url, deps())
      expect(cacheSet).not.toHaveBeenCalled()
    })

    it('a cache hit calls no provider', async () => {
      cacheGet.mockResolvedValue({
        layer: 'none',
        confident: false,
        layersTried: [],
        results: [],
        traceMoe: null,
        detections: [],
        llmHint: null,
      })
      await imageSearchService.searchByImage(url, deps())
      expect(trace).not.toHaveBeenCalled()
      expect(at).not.toHaveBeenCalled()
      expect(llm).not.toHaveBeenCalled()
    })
  })
})
