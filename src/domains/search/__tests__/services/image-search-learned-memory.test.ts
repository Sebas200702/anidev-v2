/**
 * Unit tests for the learned-memory write-back (S14).
 *
 * @module domains/search/__tests__/services/image-search-learned-memory
 */
import type { AnimeSearchCard } from '@search/types'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'http://localhost:4321' },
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
  downscaleForLlm: async (i: unknown) => i,
}))

const { LEARNED_AUTOMATIC_CAP } = await import(
  '@search/services/image-search/hash-config'
)
const { writeBackLearned } = await import(
  '@search/services/image-search/learned-memory'
)
const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

const card = { malId: 20, title: 'A' } as AnimeSearchCard
const result = (over: Partial<ImageSearchResult> = {}): ImageSearchResult => ({
  layer: 'vision_llm',
  confident: true,
  layersTried: ['vision_llm'],
  results: [card],
  traceMoe: null,
  detections: [],
  llmHint: null,
  ...over,
})
const hashes = (over = {}) => ({
  sha256: 'a'.repeat(64),
  variants: [
    { label: 'original' as const, phash: 5n, dhash: 6n },
    { label: 'trimmed' as const, phash: 7n, dhash: 8n },
  ],
  lowInformation: false,
  ...over,
})
const bytes = new Uint8Array([1, 2, 3])

describe('writeBackLearned', () => {
  const record = vi.fn()
  const compute = vi.fn()
  const deps = { record, computeQueryHashes: compute }

  beforeEach(() => {
    vi.clearAllMocks()
    record.mockResolvedValue(undefined)
    compute.mockResolvedValue(hashes())
  })

  it('records a cover-matched vision_llm result with the original variant', async () => {
    await writeBackLearned(result(), { bytes }, { coverMatch: true }, deps)
    expect(compute).toHaveBeenCalledWith(bytes)
    expect(record).toHaveBeenCalledWith({
      sha256: 'a'.repeat(64),
      phash: 5n,
      dhash: 6n,
      animeId: 20,
      source: 'llm',
      status: 'active',
      capAutomatic: LEARNED_AUTOMATIC_CAP,
    })
  })

  it('records a confident trace_moe result with source trace_moe', async () => {
    await writeBackLearned(result({ layer: 'trace_moe' }), { bytes }, {}, deps)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 20, source: 'trace_moe' })
    )
  })

  it('never records an answer only the model supports', async () => {
    await writeBackLearned(result(), { bytes }, {}, deps)
    expect(compute).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it('reuses the hashes the hash step already computed', async () => {
    const ctx = { hashes: hashes(), coverMatch: true }
    await writeBackLearned(result(), { bytes }, ctx, deps)
    expect(compute).not.toHaveBeenCalled()
    expect(record).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a non-confident result', result({ confident: false })],
    ['a hash hit', result({ layer: 'hash' })],
    ['an animetrace result', result({ layer: 'animetrace' })],
    ['no layer', result({ layer: 'none', results: [] })],
    ['an empty result list', result({ results: [] })],
  ])('never records %s', async (_label, r) => {
    await writeBackLearned(r, { bytes }, {}, deps)
    expect(record).not.toHaveBeenCalled()
  })

  it('never records a URL-only input', async () => {
    await writeBackLearned(result(), { url: 'https://x.test/a.jpg' }, {}, deps)
    expect(compute).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  const trace = result({ layer: 'trace_moe' })

  it('never records a low-information image', async () => {
    compute.mockResolvedValue(hashes({ lowInformation: true }))
    await writeBackLearned(trace, { bytes }, {}, deps)
    expect(record).not.toHaveBeenCalled()
  })

  it('swallows and logs hashing and storage errors', async () => {
    compute.mockRejectedValueOnce(new Error('bad image'))
    await expect(
      writeBackLearned(trace, { bytes }, {}, deps)
    ).resolves.toBeUndefined()
    record.mockRejectedValueOnce(new Error('db down'))
    await expect(
      writeBackLearned(trace, { bytes }, { hashes: hashes() }, deps)
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(2)
  })
})

describe('write-back wiring in the service', () => {
  const record = vi.fn()
  const compute = vi.fn()
  const findBySha256 = vi.fn()
  const llm = vi.fn()
  const trace = vi.fn()
  const deps = (): ImageSearchDeps => ({
    searchTraceMoe: trace,
    searchAnimeTrace: vi.fn(),
    searchWithVisionLlm: llm,
    findByAnilistIds: async () => [{ malId: 20 } as never],
    findByTitles: async () => [],
    hydrate: async (rows) => rows.map((r) => ({ malId: r.malId }) as never),
    cacheGet: vi.fn(async () => null),
    cacheSet: vi.fn(),
    learned: { record, computeQueryHashes: compute },
    hash: {
      computeQueryHashes: compute,
      findBySha256,
      findBySrc: vi.fn(async () => []),
      findNearest: vi.fn(async () => []),
      learned: {
        findBySha256: vi.fn(async () => []),
        findNearest: vi.fn(async () => []),
        incrementHit: vi.fn(),
      },
      findAnimeByMalIds: async (ids) =>
        ids.map((malId) => ({ malId }) as never),
    },
    llmConfigured: true,
  })

  beforeEach(() => {
    vi.clearAllMocks()
    record.mockResolvedValue(undefined)
    compute.mockResolvedValue(hashes())
    findBySha256.mockResolvedValue([])
    llm.mockResolvedValue({
      configured: false,
      confident: false,
      candidates: [],
      hint: null,
    })
    const topHit = {
      anilistId: 1,
      episode: 1,
      from: 0,
      to: 1,
      similarity: 0.95,
      filename: '',
      videoUrl: '',
      imageUrl: '',
      isAdult: false,
    }
    trace.mockResolvedValue({ topHit, confident: true, hits: [topHit] })
  })

  it('records a confident cascade answer once, off the response path', async () => {
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('trace_moe')
    await vi.waitFor(() => expect(record).toHaveBeenCalledTimes(1))
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ animeId: 20, source: 'trace_moe', phash: 5n })
    )
    expect(compute).toHaveBeenCalledTimes(1)
  })

  it('never records a hash-layer hit', async () => {
    findBySha256.mockResolvedValue([{ mediaId: 1, animeId: 5, mediaType: 'p' }])
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('hash')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(record).not.toHaveBeenCalled()
  })

  it('does not fail the search when the write-back fails', async () => {
    record.mockRejectedValue(new Error('db down'))
    const r = await imageSearchService.searchByImage({ bytes }, deps())
    expect(r.layer).toBe('trace_moe')
    await vi.waitFor(() => expect(warn).toHaveBeenCalled())
  })
})
