import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => {
  const source = () => ({ count: vi.fn(), page: vi.fn() })
  return {
    manga: source(),
    character: source(),
    staff: source(),
    studio: source(),
    magazine: source(),
    artist: source(),
    music: source(),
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
  ['staff', { id: 65, name: 'Miyano, Mamoru' }, '/staff/65/mamoru-miyano'],
  ['studio', { id: 2, name: 'Kyoto Animation' }, '/studio/2/kyoto-animation'],
  ['magazine', { id: 2, name: 'Young Animal' }, '/magazine/2/young-animal'],
  ['artist', { id: 4214, name: 'Nana Mizuki' }, '/artist/4214/nana-mizuki'],
  ['music', { id: 9, name: 'Tank!' }, '/music/9/tank'],
]

describe('entity sitemap segments', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(CASES)(
    'registers %s and lists its canonical slug URL',
    async (name, row, path) => {
      const entry = segment(name)
      expect(entry).toBeDefined()
      m[name].page.mockResolvedValue([row])
      expect(await entry?.getPage(1)).toEqual([{ path }])
    }
  )

  it('pages with the shared 10k page size', async () => {
    m.manga.page.mockResolvedValue([])
    await segment('manga')?.getPage(3)
    expect(m.manga.page).toHaveBeenCalledWith(20_000, 10_000)
  })

  it('counts pages, with at least one', async () => {
    m.staff.count.mockResolvedValue(25_001)
    expect(await segment('staff')?.countPages()).toBe(3)
    m.staff.count.mockResolvedValue(0)
    expect(await segment('staff')?.countPages()).toBe(1)
  })

  it('falls back to the bare id when the music title is missing', async () => {
    m.music.page.mockResolvedValue([{ id: 9, name: null }])
    expect(await segment('music')?.getPage(1)).toEqual([{ path: '/music/9' }])
  })
})
