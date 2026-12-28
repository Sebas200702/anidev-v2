import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  getShelves: vi.fn(),
  getDossier: vi.fn(),
  getSections: vi.fn(),
  pickHomeSearchPick: vi.fn(),
}))
vi.mock('@anime/fixtures', () => ({ animeCardFixture: { id: 1 } }))
vi.mock('@search/components/home-bands/home-column.astro', () => ({
  default: 'column',
}))
vi.mock('@search/components/home-dossier', () => ({ HomeDossier: 'dossier' }))
vi.mock('@search/components/home-search-cta', () => ({
  HomeSearchCta: 'cta',
  pickHomeSearchPick: m.pickHomeSearchPick,
}))
vi.mock('@search/components/home-shelf', () => ({ HomeShelf: 'shelf' }))
vi.mock('@search/fixtures', () => ({
  homeShelfMangaItemsFixture: [{ m: 1 }],
  homeShelfMusicItemsFixture: [{ s: 1 }],
}))
vi.mock('@search/services/home-sections', () => ({
  homeSectionsService: { getSections: m.getSections },
}))
vi.mock('@search/services/home-shelves', () => ({
  homeShelvesService: { getShelves: m.getShelves },
}))
vi.mock('@search/services/home-trending', () => ({
  homeTrendingService: { getDossier: m.getDossier },
}))
vi.mock('@components/showcase', () => ({}))

import { searchHomeShowcaseEntries } from '@search/showcase/entries-home'

const entry = (slug: string) => {
  const found = searchHomeShowcaseEntries.find((item) => item.slug === slug)
  if (!found) throw new Error(`missing ${slug}`)
  return found
}

beforeEach(() => vi.clearAllMocks())

describe('searchHomeShowcaseEntries', () => {
  it('registers the home components', () => {
    expect(searchHomeShowcaseEntries.map((item) => item.slug)).toEqual([
      'home-shelf',
      'home-column',
      'home-dossier',
      'home-search-cta',
    ])
  })

  it('fixtures hold eight cards for the shelf', () => {
    const { fixture } = entry('home-shelf') as unknown as {
      fixture: { shelf: { items: unknown[] } }
    }
    expect(fixture.shelf.items).toHaveLength(8)
  })

  it('presets switch the shelf catalog', () => {
    const presets = entry('home-shelf').presets ?? []
    const manga = presets.find((p) => p.label === 'manga shelf')
    expect(manga?.values['shelf.kind']).toBe('manga')
    expect(manga?.values['shelf.items']).toBe('[{"m":1}]')
    const music = presets.find((p) => p.label === 'music shelf')
    expect(music?.values['shelf.items']).toBe('[{"s":1}]')
  })

  it('loads the first live shelf', async () => {
    m.getShelves.mockResolvedValue([{ slot: 'a' }, { slot: 'b' }])
    expect(await entry('home-shelf').load?.({})).toEqual({
      shelf: { slot: 'a' },
      index: 0,
    })
  })

  it('has no live shelf when none is drawn', async () => {
    m.getShelves.mockResolvedValue([])
    expect(await entry('home-shelf').load?.({})).toBeUndefined()
  })

  it('loads the live dossier', async () => {
    m.getDossier.mockResolvedValue([{ kind: 'anime' }])
    expect(await entry('home-dossier').load?.({})).toEqual({
      entries: [{ kind: 'anime' }],
      headingId: 'showcase-dossier',
    })
  })

  it('has no live dossier without entries', async () => {
    m.getDossier.mockResolvedValue([])
    expect(await entry('home-dossier').load?.({})).toBeUndefined()
  })

  it('loads the sections of one live home draw', async () => {
    m.getSections.mockResolvedValue([{ group: 'shelf' }])
    expect(await entry('home-column').load?.({})).toEqual({
      sections: [{ group: 'shelf' }],
    })
  })

  it('builds the search CTA from the title a home draw features', async () => {
    m.getSections.mockResolvedValue([{ group: 'spotlight' }])
    m.pickHomeSearchPick.mockReturnValue({ title: 't' })
    expect(await entry('home-search-cta').load?.({})).toEqual({
      headingId: 'showcase-search-cta',
      pick: { title: 't' },
    })
    expect(m.pickHomeSearchPick).toHaveBeenCalledWith([{ group: 'spotlight' }])
  })
})
