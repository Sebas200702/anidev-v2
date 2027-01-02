/** Specs of the TV home loader. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getCarousel, getSections, getLatest, wrap, warn } = vi.hoisted(() => ({
  getCarousel: vi.fn(),
  getSections: vi.fn(),
  getLatest: vi.fn(),
  wrap: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))
vi.mock('@anime/services/anime-carousel', () => ({
  animeCarouselService: { getCarousel },
}))
vi.mock('@search/services/home-sections', () => ({
  homeSectionsService: { getSections },
}))
vi.mock('@news/services/news-pages', () => ({ newsPageService: { getLatest } }))
vi.mock('@tv/cache/tv-home', () => ({
  tvHomeCache: { with: () => ({ wrap }) },
}))

const { tvHomeService } = await import('@tv/services/tv-home')
const shelf = (title: string) => ({
  group: 'shelf',
  key: title,
  shelf: {
    kind: 'anime',
    title,
    items: [{ malId: 3, title: 'Three', imageUrl: '/3' }],
  },
})
const feature = { malId: 9, title: 'Nine' }

beforeEach(() => {
  wrap.mockImplementation((_: string, compute: () => unknown) => compute())
  getCarousel.mockResolvedValue({ items: [{ malId: 1 }, { malId: 2 }] })
  getSections.mockResolvedValue([
    shelf('Popular anime'),
    { group: 'spotlight', key: 'spotlight', feature },
    { group: 'banner', key: 'banner', feature },
    {
      group: 'dossier',
      key: 'dossier',
      entries: [
        {
          title: 'Ten',
          href: '/anime/10/ten',
          workUrls: [],
          metric: { label: 'Members', value: '3M' },
        },
      ],
    },
  ])
  getLatest.mockResolvedValue([])
})

describe('tvHomeService.getHome', () => {
  it('shows every slide and the sections of the site in their order', async () => {
    const { slides, blocks } = await tvHomeService.getHome()
    expect(slides).toHaveLength(2)
    expect(
      blocks.map((block) => ('title' in block ? block.title : block.kind))
    ).toEqual([
      'Popular anime',
      'Spotlight',
      'Recommended',
      'discord',
      'Trending now',
    ])
  })

  it('keeps the anime of the slides out of the sections', async () => {
    await tvHomeService.getHome()
    await expect(getSections.mock.calls.at(-1)?.[0]).resolves.toEqual([1, 2])
  })

  it('closes with the news', async () => {
    getLatest.mockResolvedValue([
      {
        card: { id: 7, title: 'News', publishedAt: '2027-01-01T00:00:00Z' },
        subject: null,
      },
    ])
    const { blocks } = await tvHomeService.getHome()
    expect(blocks.at(-1)).toMatchObject({
      title: 'Latest news',
      items: [{ href: '/tv/news/7' }],
    })
  })

  it('keeps the rest when one part fails', async () => {
    getCarousel.mockRejectedValueOnce(new Error('db'))
    const { slides, blocks } = await tvHomeService.getHome()
    expect(slides).toEqual([])
    expect(blocks.length).toBeGreaterThan(0)
  })

  it('offers nothing when nothing loads', async () => {
    getCarousel.mockRejectedValueOnce(new Error('db'))
    getSections.mockRejectedValueOnce(new Error('db'))
    expect(await tvHomeService.getHome()).toEqual({ slides: [], blocks: [] })
  })
})
