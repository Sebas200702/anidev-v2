import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)

const m = vi.hoisted(() => {
  const keyset = () => ({ layout: vi.fn(), after: vi.fn() })
  const list = () => ({ all: vi.fn() })
  return {
    manga: keyset(),
    character: keyset(),
    music: keyset(),
    studio: list(),
    magazine: list(),
    artist: list(),
    news: list(),
  }
})
vi.mock('@seo/repositories/sitemap-entities', () => ({
  sitemapEntitiesRepository: m,
}))
vi.mock('@seo/repositories/sitemap', () => ({
  sitemapRepository: {
    countAnime: vi.fn(),
    getAnimePage: vi.fn(),
    getGenreNames: vi.fn(),
  },
}))

import { SITEMAP_SEGMENTS } from '@seo/config'

const segment = (name: string) =>
  SITEMAP_SEGMENTS.find((entry) => entry.name === name)

const CASES: [keyof typeof m, { id: number; name: string | null }, string][] = [
  ['manga', { id: 2, name: 'Berserk' }, '/manga/2/berserk'],
  ['character', { id: 422, name: 'Guts' }, '/character/422/guts'],
  ['studio', { id: 2, name: 'Kyoto Animation' }, '/studio/2/kyoto-animation'],
  ['magazine', { id: 2, name: 'Young Animal' }, '/magazine/2/young-animal'],
  ['artist', { id: 4214, name: 'Nana Mizuki' }, '/artist/4214/nana-mizuki'],
  ['music', { id: 9, name: 'Tank!' }, '/music/9/tank'],
]

const KEYSET = ['manga', 'character', 'music'] as const
const LISTS = ['studio', 'magazine', 'artist'] as const

describe('entity sitemap segments', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const name of KEYSET) {
      m[name].layout.mockResolvedValue({ boundaries: [], hasTail: true })
      m[name].after.mockResolvedValue([])
    }
    for (const name of LISTS) m[name].all.mockResolvedValue([])
  })

  it.each(CASES)(
    'registers %s and lists its canonical slug URL',
    async (name, row, path) => {
      const entry = segment(name)
      expect(entry).toBeDefined()
      const source = m[name]
      if ('all' in source) source.all.mockResolvedValue([row])
      else source.after.mockResolvedValue([row])
      expect(await entry?.getPage(1)).toEqual([{ path }])
    }
  )

  it('pages by id range, each closed by its boundary', async () => {
    m.manga.layout.mockResolvedValue({ boundaries: [100, 200], hasTail: true })
    await segment('manga')?.getPage(3)
    expect(m.manga.after).toHaveBeenCalledWith(200, 50_000, null)
    await segment('manga')?.getPage(2)
    expect(m.manga.after).toHaveBeenCalledWith(100, 50_000, 200)
    await segment('manga')?.getPage(1)
    expect(m.manga.after).toHaveBeenCalledWith(null, 50_000, 100)
    expect(m.manga.layout).toHaveBeenCalledWith(10_000)
  })

  it('lists nothing for a page past the layout', async () => {
    m.character.layout.mockResolvedValue({ boundaries: [100], hasTail: false })
    expect(await segment('character')?.getPage(3)).toEqual([])
    expect(m.character.after).not.toHaveBeenCalled()
  })

  it('counts pages from the layout, with at least one', async () => {
    m.character.layout.mockResolvedValue({ boundaries: [1, 2], hasTail: true })
    expect(await segment('character')?.countPages()).toBe(3)
    m.character.layout.mockResolvedValue({ boundaries: [], hasTail: false })
    expect(await segment('character')?.countPages()).toBe(1)
  })

  it('slices a small family from one cached list', async () => {
    const rows = Array.from({ length: 10_001 }, (_, i) => ({
      id: i + 1,
      name: `Artist ${i + 1}`,
    }))
    m.artist.all.mockResolvedValue(rows)
    expect(await segment('artist')?.countPages()).toBe(2)
    expect(await segment('artist')?.getPage(2)).toHaveLength(1)
    expect(await segment('artist')?.getPage(3)).toEqual([])
  })

  it('has one page when a small family is empty', async () => {
    expect(await segment('studio')?.countPages()).toBe(1)
  })

  it('has no staff segment: nothing ranks staff pages', () => {
    expect(segment('staff')).toBeUndefined()
  })

  it('falls back to the bare id when the music title is missing', async () => {
    m.music.after.mockResolvedValue([{ id: 9, name: null }])
    expect(await segment('music')?.getPage(1)).toEqual([{ path: '/music/9' }])
  })
})

describe('news segment', () => {
  it('lists published articles and then the landing too', async () => {
    m.news.all.mockResolvedValue([{ id: 4, name: 'firefly' }])
    await expect(segment('news')?.getPage(1)).resolves.toEqual([
      { path: '/news' },
      { path: '/news/4/firefly' },
    ])
  })

  it('lists nothing without articles', async () => {
    m.news.all.mockResolvedValue([])
    await expect(segment('news')?.getPage(1)).resolves.toEqual([])
  })
})
