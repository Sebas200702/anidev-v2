/**
 * The public answer when no vision provider is configured.
 *
 * @module domains/search/__tests__/services/image-search-unconfigured
 */

import type { ImageSearchDeps } from '@search/services/image-search/service'
import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { APP_BASE_URL: 'http://x.test' } }))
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

const cacheSet = vi.fn(async () => {})
const deps: ImageSearchDeps = {
  searchTraceMoe: async () => ({ topHit: null, confident: false, hits: [] }),
  findByAnilistIds: async () => [],
  findByTitles: async () => [],
  hydrate: async () => [],
  cacheGet: async () => null,
  cacheSet,
}

const portrait = async () =>
  new Uint8Array(
    await sharp({
      create: { width: 30, height: 60, channels: 3, background: '#336699' },
    })
      .png()
      .toBuffer()
  )

describe('no vision provider configured', () => {
  it.each([
    ['auto', []],
    ['vision_llm', ['vision_llm']],
  ] as const)(
    '%s mode answers without a hint and caches',
    async (mode, tried) => {
      cacheSet.mockClear()
      const result = await imageSearchService.searchByImage(
        { bytes: await portrait(), mode },
        deps
      )
      expect(result).toMatchObject({ layer: 'none', llmHint: null })
      expect(result.layersTried).toEqual(tried)
      expect(cacheSet).toHaveBeenCalled()
    }
  )
})
