import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'https://anidev.example',
  },
}))
const cache = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withStaleCache: vi.fn(async (opts: { compute: () => Promise<unknown> }) => ({
    value: await opts.compute(),
    isStale: false,
  })),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: cache.cacheGet,
  cacheSet: cache.cacheSet,
}))
vi.mock('@lib/cache/cache-store', () => ({
  withStaleCache: cache.withStaleCache,
}))
vi.mock('@seo/constants', async (orig) => ({
  ...(await orig<typeof import('@seo/constants')>()),
  SITEMAP_PAGE_SIZE: 2,
}))

const repo = vi.hoisted(() => ({
  countAnime: vi.fn(),
  getAnimePage: vi.fn(),
  getGenreNames: vi.fn(),
}))
vi.mock('@seo/repositories/sitemap', () => ({ sitemapRepository: repo }))

vi.mock('@seo/repositories/sitemap-entities', () => {
  const row = { id: 7, name: 'Berserk' }
  const source = () => ({
    layout: vi.fn().mockResolvedValue({ boundaries: [], hasTail: true }),
    after: vi.fn().mockResolvedValue([row]),
    all: vi.fn().mockResolvedValue([row]),
  })
  return {
    sitemapEntitiesRepository: {
      manga: source(),
      character: source(),
      staff: source(),
      studio: source(),
      magazine: source(),
      artist: source(),
      music: source(),
    },
  }
})

const { sitemapService } = await import('@seo/services/sitemap')

describe('sitemapService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    repo.countAnime.mockResolvedValue(3)
    repo.getAnimePage.mockResolvedValue([{ malId: 1, title: 'Cowboy Bebop' }])
    repo.getGenreNames.mockResolvedValue(['Slice of Life'])
  })

  it('indexes every page of every segment', async () => {
    const { value } = await sitemapService.getIndex()
    for (const file of ['static-1', 'anime-1', 'anime-2', 'genres-1']) {
      expect(value).toContain(`/sitemaps/${file}.xml`)
    }
    expect(value).not.toContain('anime-3')
  })

  it('renders anime detail URLs with their slug', async () => {
    const { value } = await sitemapService.getPage('anime', 2)
    expect(repo.getAnimePage).toHaveBeenCalledWith(2, 2)
    expect(value).toContain(
      '<loc>https://anidev.example/anime/1/cowboy-bebop</loc>'
    )
  })

  it('indexes and renders the entity segments', async () => {
    const index = (await sitemapService.getIndex()).value
    for (const name of [
      'manga',
      'character',
      'staff',
      'studio',
      'magazine',
      'artist',
      'music',
    ]) {
      expect(index).toContain(`/sitemaps/${name}-1.xml`)
    }
    const { value } = await sitemapService.getPage('manga', 1)
    expect(value).toContain('<loc>https://anidev.example/manga/7/berserk</loc>')
  })

  it('lists genres as composed search URLs', async () => {
    const { value } = await sitemapService.getPage('genres', 1)
    expect(value).toContain(
      '<loc>https://anidev.example/search/anime/genre-slice-of-life</loc>'
    )
    expect(value).not.toContain('/search?')
  })

  it('lists each genre slug once', async () => {
    repo.getGenreNames.mockResolvedValue(['Josei', 'josei', 'Sci-Fi'])
    const { value } = await sitemapService.getPage('genres', 1)
    expect(value.match(/genre-josei/g)).toHaveLength(1)
    expect(value).toContain('/search/anime/genre-sci-fi')
  })

  it.each([
    ['unknown', 1],
    ['anime', 3],
    ['anime', 0],
    ['static', 2],
  ])('rejects %s-%i as SITEMAP_NOT_FOUND', async (segment, page) => {
    await expect(sitemapService.getPage(segment, page)).rejects.toMatchObject({
      code: 'SITEMAP_NOT_FOUND',
    })
  })
})
