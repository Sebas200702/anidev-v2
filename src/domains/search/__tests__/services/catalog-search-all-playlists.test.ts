/**
 * Tests for the playlists section of {@link catalogSearchAllService}.
 *
 * @module domains/search/__tests__/services/catalog-search-all-playlists
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as cacheModule from '@lib/cache'
import { asStaleCacheMock } from '@shared/__tests__/helpers/cache-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)

const { search, findPublished } = vi.hoisted(() => ({
  search: vi.fn(),
  findPublished: vi.fn(),
}))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))
vi.mock('@user/repositories/playlist', () => ({
  playlistRepository: { findPublished },
}))

const { catalogSearchAllService } = await import(
  '@search/services/catalog-search-all'
)
const {
  catalogSearchAllResultSchema,
  catalogSearchAllWithPlaylistsResultSchema,
} = await import('@search/schemas/catalog-search-all-schema')
const cache = asStaleCacheMock(cacheModule)

const row = (id: number, name: string, likeCount = 0) => ({
  id,
  userId: 'u1',
  ownerKind: 'user',
  generatorKey: null,
  sourcePlaylistId: null,
  name,
  description: null,
  visibility: 'published',
  publishedAt: new Date('2026-01-01T00:00:00Z'),
  likeCount,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  trackCount: 3,
})

const query = { q: 'rock', limit: 2 }

describe('catalogSearchAllService.searchWithPlaylists', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    search.mockImplementation(async ({ type }: { type: string }) => ({
      value: { type, list: [], total: 0 },
      isStale: false,
    }))
    findPublished.mockResolvedValue([row(1, 'Rock mix', 5)])
  })

  it('appends a playlists section after the catalogs', async () => {
    const { value } = await catalogSearchAllService.searchWithPlaylists(query)

    const last = value[value.length - 1]
    expect(last).toMatchObject({ type: 'playlists', total: 1, error: false })
    expect(last.list[0]).toMatchObject({ id: 1, name: 'Rock mix' })
    expect(last.list[0]).not.toHaveProperty('userId')
  })

  it('searches published playlists only', async () => {
    await catalogSearchAllService.searchWithPlaylists(query)

    const params = findPublished.mock.calls[0][0]
    expect(params).toMatchObject({ query: 'rock', sort: 'likes', offset: 0 })
    expect(params.ownerKind).toBeUndefined()
  })

  it('ranks the closest name first and honors the limit', async () => {
    findPublished.mockResolvedValue([
      row(1, 'Loved rock songs', 99),
      row(2, 'Rock', 1),
      row(3, 'Rock classics', 50),
    ])

    const { value } = await catalogSearchAllService.searchWithPlaylists(query)

    const playlists = value[value.length - 1]
    expect(playlists.list.map((card) => (card as { id: number }).id)).toEqual([
      2, 3,
    ])
  })

  it('flags a failing playlists search without failing the answer', async () => {
    findPublished.mockRejectedValue(new Error('down'))

    const { value } = await catalogSearchAllService.searchWithPlaylists(query)

    expect(value[value.length - 1]).toEqual({
      type: 'playlists',
      list: [],
      total: 0,
      error: true,
    })
    expect(value[0].type).toBe('anime')
  })

  it('keeps the catalogs answer unchanged apart from the new section', async () => {
    const plain = await catalogSearchAllService.search(query)
    const withPlaylists =
      await catalogSearchAllService.searchWithPlaylists(query)

    expect(withPlaylists.value.slice(0, -1)).toEqual(plain.value)
    expect(
      plain.value.some(({ type }) => (type as string) === 'playlists')
    ).toBe(false)
    expect(cache.withStaleCache).toHaveBeenCalled()
  })

  it('validates against the extended result schema', async () => {
    const { value } = await catalogSearchAllService.searchWithPlaylists(query)

    expect(
      catalogSearchAllWithPlaylistsResultSchema.safeParse(value).success
    ).toBe(true)
    expect(catalogSearchAllResultSchema.safeParse(value).success).toBe(false)
  })
})
