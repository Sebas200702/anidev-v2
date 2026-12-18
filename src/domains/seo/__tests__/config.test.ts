import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)
vi.mock('@seo/repositories/sitemap-entities', () => ({
  sitemapEntitiesRepository: {},
}))

const m = vi.hoisted(() => ({ getAnimePage: vi.fn() }))
vi.mock('@seo/repositories/sitemap', () => ({
  sitemapRepository: {
    countAnime: vi.fn(),
    getAnimePage: m.getAnimePage,
    getGenreNames: vi.fn(),
  },
}))

import { SITEMAP_SEGMENTS } from '@seo/config'

const anime = SITEMAP_SEGMENTS.find(({ name }) => name === 'anime')

describe('anime sitemap paths', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the canonical slug URL, and the bare id when there is no slug', async () => {
    m.getAnimePage.mockResolvedValue([
      { malId: 1, title: 'Cowboy Bebop' },
      { malId: 5, title: '???' },
    ])
    expect(await anime?.getPage(1)).toEqual([
      { path: '/anime/1/cowboy-bebop' },
      { path: '/anime/5' },
    ])
  })
})
