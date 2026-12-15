/**
 * Unit tests for the non-anime result rows of the search page.
 *
 * @module domains/search/__tests__/mappers/search-result-row
 */
import { describe, expect, it } from 'vitest'
import {
  mapAnimeListRows,
  mapMangaListRows,
  mapSearchResultRows,
} from '@search/mappers/search-result-row'
import type { CatalogSearchResult } from '@search/services/catalog-search'

const rows = (result: unknown) =>
  mapSearchResultRows(result as CatalogSearchResult)

describe('mapSearchResultRows', () => {
  it('keeps the quick-search facts of a manga and links its page', () => {
    const [row] = rows({
      type: 'manga',
      total: 1,
      list: [
        {
          malId: 2,
          title: 'Berserk',
          titleEnglish: null,
          type: 'Manga',
          year: 1989,
          status: 'Publishing',
          score: 9.47,
          chapters: 380,
          volumes: 42,
          serialization: null,
          imageUrl: '/media/a.jpg',
          smallImageUrl: '/media/a-s.jpg',
          altImageText: 'Berserk cover',
        },
      ],
    })
    expect(row).toMatchObject({
      key: 'manga-2',
      title: 'Berserk',
      status: 'Publishing',
      score: '9.47',
      thumb: 'book',
      imageUrl: '/media/a-s.jpg',
    })
    expect(row.href).toBe('/manga/2/berserk')
  })

  it('maps music with its badge, artists, playback and anime link', () => {
    const [row] = rows({
      type: 'music',
      total: 1,
      list: [
        {
          id: 7,
          title: 'Tank!',
          type: 'opening',
          typeCode: 'OP',
          artists: [{ name: 'Seatbelts', malId: 1 }],
          coverUrl: '/c.jpg',
          audioUrl: '/a.mp3',
          streams: [{ provider: 'spotify', url: 'https://s/x' }],
          anime: { malId: 1, title: 'Cowboy Bebop' },
        },
      ],
    })
    expect(row).toMatchObject({
      key: 'music-7',
      badge: 'OP',
      subtitle: 'Seatbelts',
      meta: 'Cowboy Bebop',
      audioUrl: '/a.mp3',
      href: '/anime/1/cowboy-bebop',
    })
  })

  it('returns no rows for the anime catalog (it renders cards)', () => {
    expect(rows({ type: 'anime', total: 0, list: [] })).toEqual([])
  })
})

describe('mapAnimeListRows', () => {
  it('turns anime cards into poster rows linking to the anime', () => {
    const [row] = mapAnimeListRows([
      {
        malId: 52991,
        title: 'Sousou no Frieren',
        type: 'TV',
        year: 2023,
        status: 'Finished Airing',
        score: 9.24,
        imageUrl: '/i.jpg',
        smallImageUrl: '/s.jpg',
        altImageText: 'Frieren',
      },
    ] as never)
    expect(row).toMatchObject({
      key: 'anime-52991',
      title: 'Sousou no Frieren',
      href: '/anime/52991/sousou-no-frieren',
      thumb: 'poster',
      score: '9.24',
    })
  })
})

describe('mapMangaListRows', () => {
  it('turns manga list cards into book rows linking the manga page', () => {
    const [row] = mapMangaListRows([
      {
        malId: 2,
        title: 'Berserk',
        type: 'Manga',
        year: 1989,
        status: 'Publishing',
        score: 9.47,
        chapters: null,
        imageUrl: '/media/manga/2/image/default/1',
        smallImageUrl: '/media/manga/2/image/small/1',
        altImageText: 'Berserk',
      },
    ])

    expect(row).toMatchObject({
      key: 'manga-2',
      title: 'Berserk',
      href: '/manga/2/berserk',
      thumb: 'book',
      isRound: false,
      imageUrl: '/media/manga/2/image/small/1',
    })
  })

  it('returns no rows for an empty shelf', () => {
    expect(mapMangaListRows([])).toEqual([])
  })
})
