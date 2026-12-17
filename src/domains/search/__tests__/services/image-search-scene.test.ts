/**
 * Scene layer in the cascade (S21): acceptance, grouping, budget and the
 * `IMAGE_SEARCH_SCENE_ENABLED` / `IMAGE_SEARCH_TRACE_MOE_ENABLED` matrix.
 *
 * @module domains/search/__tests__/services/image-search-scene
 */

import type { AnimeDB } from '@anime/types'
import type { SceneFrameHit } from '@search/repositories/scene-frame'
import { imageSearchResultSchema } from '@search/schemas/image-search-schema'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'
import type { ImageSearchDeps } from '@search/services/image-search/service'
import sharp from 'sharp'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    APP_BASE_URL: 'http://localhost:4321',
    TRACE_MOE_BASE_URL: 'https://api.trace.moe',
    ANIMETRACE_BASE_URL: 'https://api.animetrace.com',
    IMAGE_SEARCH_LLM_BASE_URL: 'https://example.invalid',
    IMAGE_SEARCH_LLM_MODEL: 'm',
  },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))
vi.mock('@search/services/image-search/scene-config', async (orig) => ({
  ...(await orig<
    typeof import('@search/services/image-search/scene-config')
  >()),
  SCENE_STEP_TIMEOUT_MS: 40,
}))

const { imageSearchService } = await import(
  '@search/services/image-search/service'
)

const card = (malId: number, title: string): AnimeSearchCard => ({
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
})
const row = (malId: number, title: string) =>
  ({ malId, title }) as unknown as AnimeDB
const hit = (
  animeId: number,
  episode: number,
  ptsMs: number,
  distance: number
): SceneFrameHit => ({ animeId, episode, ptsMs, distance })

const never = () => new Promise<never>(() => {})

describe('scene layer in the cascade', () => {
  let landscape: Uint8Array
  let portrait: Uint8Array
  const makeJpeg = async (width: number, height: number) =>
    new Uint8Array(
      await sharp({
        create: {
          width,
          height,
          channels: 3,
          background: { r: 90, g: 40, b: 160 },
        },
      })
        .jpeg()
        .toBuffer()
    )
  beforeAll(async () => {
    landscape = await makeJpeg(64, 36)
    portrait = await makeJpeg(36, 64)
  })

  const traceMoe = vi.fn<NonNullable<ImageSearchDeps['searchTraceMoe']>>()
  const findByAnilistIds =
    vi.fn<NonNullable<ImageSearchDeps['findByAnilistIds']>>()
  const findNearest = vi.fn()
  const computeQueryHashes = vi.fn()

  const deps = (extra: Partial<ImageSearchDeps> = {}): ImageSearchDeps => ({
    searchTraceMoe: traceMoe,
    searchAnimeTrace: vi.fn(),
    searchWithVisionLlm: vi.fn(),
    findByAnilistIds,
    findByTitles: vi.fn(),
    hydrate: async (rows) => rows.map((r) => card(r.malId, r.title)),
    cacheGet: vi.fn(async () => null),
    cacheSet: vi.fn(async () => {}),
    llmConfigured: false,
    animeTraceEnabled: false,
    learned: { record: async () => {} } as never,
    hash: {
      computeQueryHashes: async () => ({
        sha256: 'x',
        variants: [],
        lowInformation: false,
      }),
      learned: {
        findBySha256: async () => [],
        findNearest: async () => [],
        incrementHit: async () => {},
      },
      findBySha256: async () => [],
      findBySrc: async () => [],
      findNearest: async () => [],
    },
    scene: {
      computeQueryHashes,
      findNearest,
      findAnimeByMalIds: async (ids) => ids.map((id) => row(id, `A${id}`)),
    },
    ...extra,
  })

  const traceHit = (similarity = 0.95) => ({
    anilistId: 9,
    episode: 1,
    from: 0,
    to: 1,
    similarity,
    filename: 'f.mkv',
    videoUrl: '',
    imageUrl: '',
    isAdult: false,
  })

  beforeEach(() => {
    for (const m of [
      traceMoe,
      findByAnilistIds,
      findNearest,
      computeQueryHashes,
    ])
      m.mockReset()
    computeQueryHashes.mockResolvedValue({
      sha256: 's',
      variants: [{ label: 'original', phash: 1n, dhash: 2n }],
      lowInformation: false,
    })
    traceMoe.mockResolvedValue({
      topHit: traceHit(),
      confident: true,
      hits: [traceHit()],
    })
    findByAnilistIds.mockResolvedValue([row(9, 'Trace')])
  })

  it('accepts a frame within the threshold and maps episode / time / similarity', async () => {
    findNearest.mockResolvedValue([
      hit(7, 5, 752_000, 5),
      hit(7, 5, 754_000, 2),
      hit(7, 5, 756_000, 6),
    ])
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true })
    )
    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('scene')
    expect(result.confident).toBe(true)
    expect(result.layersTried).toEqual(['scene'])
    expect(result.results.map((r) => r.malId)).toEqual([7])
    expect(result.scene).toEqual({
      malId: 7,
      episode: 5,
      from: 752,
      to: 756,
      at: 754,
      similarity: 0.984,
    })
    expect(traceMoe).not.toHaveBeenCalled()
  })

  it('answers an opening frame with the anime and the segment, no episode or time (S22)', async () => {
    findNearest.mockResolvedValue([
      { ...hit(7, 1, 30_000, 2), segment: 'op' },
      hit(7, 1, 31_000, 4),
    ])
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true })
    )
    expect(imageSearchResultSchema.parse(result)).toEqual(result)
    expect(result.layer).toBe('scene')
    expect(result.results.map((r) => r.malId)).toEqual([7])
    expect(result.scene).toEqual({ malId: 7, segment: 'op', similarity: 0.984 })
  })

  it('rejects frames above the threshold and continues to trace.moe', async () => {
    findNearest.mockResolvedValue([hit(7, 5, 1000, 20)])
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true })
    )
    expect(result.layer).toBe('trace_moe')
    expect(result.layersTried).toEqual(['scene', 'trace_moe'])
    expect(result).not.toHaveProperty('scene')
  })

  it('scene off: trace.moe only, result without a scene field', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps()
    )
    expect(result.layer).toBe('trace_moe')
    expect(result.layersTried).toEqual(['trace_moe'])
    expect(result).not.toHaveProperty('scene')
    expect(findNearest).not.toHaveBeenCalled()
    expect(computeQueryHashes).not.toHaveBeenCalled()
  })

  it('scene on + trace.moe off: the scene layer runs alone', async () => {
    findNearest.mockResolvedValue([hit(7, 1, 1000, 0)])
    const hitResult = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true, traceMoeEnabled: false })
    )
    expect(hitResult.layer).toBe('scene')

    findNearest.mockResolvedValue([hit(7, 1, 1000, 40)])
    const miss = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true, traceMoeEnabled: false })
    )
    expect(miss.layer).toBe('none')
    expect(miss.layersTried).toEqual(['scene'])
    expect(traceMoe).not.toHaveBeenCalled()
  })

  it('scene off + trace.moe off: no screenshot layer at all', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ traceMoeEnabled: false })
    )
    expect(result.layer).toBe('none')
    expect(result.layersTried).toEqual([])
    expect(traceMoe).not.toHaveBeenCalled()
    expect(findNearest).not.toHaveBeenCalled()
  })

  it('skips the scene layer for portrait images (not screenshots)', async () => {
    const result = await imageSearchService.searchByImage(
      { bytes: portrait },
      deps({ sceneEnabled: true })
    )
    expect(findNearest).not.toHaveBeenCalled()
    expect(result.layersTried).not.toContain('scene')
  })

  it('queries every hash variant and keeps the closest frame', async () => {
    computeQueryHashes.mockResolvedValue({
      sha256: 's',
      variants: [
        { label: 'original', phash: 1n, dhash: 2n },
        { label: 'trimmed', phash: 3n, dhash: 4n },
      ],
      lowInformation: false,
    })
    findNearest
      .mockResolvedValueOnce([hit(7, 1, 1000, 11)])
      .mockResolvedValueOnce([hit(8, 2, 2000, 3)])
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true })
    )
    expect(findNearest).toHaveBeenCalledTimes(2)
    expect(result.results.map((r) => r.malId)).toEqual([8, 7])
    expect(result.scene?.malId).toBe(8)
  })

  it('a failing lookup falls through to trace.moe and is not cached', async () => {
    findNearest.mockRejectedValue(new Error('db down'))
    const cacheSet = vi.fn(async () => {})
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true, cacheSet })
    )
    expect(result.layer).toBe('trace_moe')
    expect(result.layersTried).toEqual(['scene', 'trace_moe'])
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('caps a slow lookup at the step timeout and lets trace.moe answer', async () => {
    findNearest.mockImplementation(never)
    const started = Date.now()
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({ sceneEnabled: true })
    )
    expect(Date.now() - started).toBeLessThan(1500)
    expect(result.layer).toBe('trace_moe')
  })

  it('returns the best result so far when the shared budget expires', async () => {
    findNearest.mockImplementation(never)
    const cacheSet = vi.fn(async () => {})
    const result = await imageSearchService.searchByImage(
      { bytes: landscape },
      deps({
        sceneEnabled: true,
        traceMoeEnabled: false,
        budgetMs: 10,
        cacheSet,
      })
    )
    expect(result.layer).toBe('none')
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('skips the scene layer for a URL input without bytes', async () => {
    const result = await imageSearchService.searchByImage(
      { url: 'https://example.com/frame.jpg' },
      deps({ sceneEnabled: true })
    )
    expect(findNearest).not.toHaveBeenCalled()
    expect(result.layer).toBe('trace_moe')
  })
})
