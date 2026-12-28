import { describe, expect, it, vi } from 'vitest'
import { buildMangaInfoGroups } from '@manga/components/manga-page/info-groups'
import type { MangaPage } from '@manga/services/manga-page'
import { mangaHeroFixture } from '@manga/showcase/fixtures'

// The page loaders of the utils barrel reach the database.
vi.mock('@manga/utils/manga-page/util', () => ({}))
vi.mock('@manga/utils/manga-page/resolve-bare-manga', () => ({}))
vi.mock('@manga/components/manga-chapter-list/format', () => ({
  formatChapterDate: () => 'Oct 15, 2025',
}))

const page = {
  full: {
    ...mangaHeroFixture,
    members: 181968,
    favorites: 7848,
    staff: [
      { staffId: 1, name: 'Yamada, Kanehito', role: 'Story', imageUrl: '' },
      { staffId: 2, name: 'Abe, Tsukasa', role: 'Art', imageUrl: '' },
    ],
    publishers: [
      { producerId: 7, name: 'Shounen Sunday', role: 'serialization' },
    ],
  },
  relatedAnime: [
    {
      malId: 52991,
      title: 'Sousou no Frieren',
      type: 'TV',
      episodes: 28,
      year: 2023,
      imageUrl: '/a.jpg',
      smallImageUrl: '/s.jpg',
    },
  ],
} as unknown as MangaPage

describe('buildMangaInfoGroups', () => {
  it('follows the board order', () => {
    expect(buildMangaInfoGroups(page).map(({ title }) => title)).toEqual([
      'Audience',
      'Made by',
      'Adapted into',
      'Details',
      undefined,
    ])
  })

  it('credits authors, links the magazine and the adaptation', () => {
    const out = JSON.stringify(buildMangaInfoGroups(page))
    expect(out).toContain('/staff/1/')
    expect(out).toContain('/staff/2/')
    expect(out).toContain('/magazine/7/shounen-sunday')
    expect(out).toContain('TV · 28 episodes · 2023')
    expect(out).toContain('181,968')
    expect(out).toContain('7,848')
  })

  it('leaves out the groups without data', () => {
    const bare = {
      full: {
        ...page.full,
        members: null,
        favorites: null,
        staff: [],
        publishers: [],
        serialization: null,
        genres: [],
        themes: [],
        demographics: [],
      },
      relatedAnime: [],
    } as unknown as MangaPage
    expect(buildMangaInfoGroups(bare).map(({ title }) => title)).toEqual([
      'Details',
    ])
  })
})

describe('magazine art', () => {
  const magazineCard = (name: string) =>
    buildMangaInfoGroups({
      ...page,
      full: {
        ...page.full,
        publishers: [{ producerId: 83, name, role: 'serialization' }],
      },
    })
      .flatMap(({ blocks }) => blocks)
      .flatMap((block) => (block.kind === 'cards' ? block.cards : []))
      .find(({ title }) => title === name)

  it('draws the logo of a magazine that has one', () => {
    expect(magazineCard('Shounen Jump (Weekly)')).toMatchObject({
      imageUrl: '/magazines/shounen-jump-weekly.svg',
      isLogo: true,
    })
  })

  it('leaves the initials to a magazine without one', () => {
    expect(magazineCard('Nowhere Monthly')).not.toHaveProperty('imageUrl')
  })
})
