/**
 * Unit tests for the non-anime result rows of the search page.
 *
 * @module domains/search/__tests__/mappers/search-result-row
 */
import { describe, expect, it } from 'vitest'
import {
  mapAnimeListRows,
  mapSearchResultRows,
} from '@search/mappers/search-result-row'
import type { CatalogSearchResult } from '@search/services/catalog-search'

const rows = (result: unknown) =>
  mapSearchResultRows(result as CatalogSearchResult)

describe('mapSearchResultRows', () => {
  it('keeps the quick-search facts of a manga, without a self link', () => {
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
    expect(row.href).toBeUndefined()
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
      href: '/anime/1',
    })
  })

  it('links studios to their anime and magazines to their manga', () => {
    const [studio] = rows({
      type: 'studios',
      total: 1,
      list: [
        {
          malId: 11,
          name: 'Madhouse',
          works: 400,
          established: null,
          role: 'studio',
        },
      ],
    })
    expect(studio.href).toBe('/search/anime/producer-11')
    const [magazine] = rows({
      type: 'magazines',
      total: 1,
      list: [
        {
          malId: 83,
          name: 'Shounen Jump (Weekly)',
          works: 900,
          publisher: null,
          topManga: null,
        },
      ],
    })
    expect(magazine.href).toBe('/search/manga/magazine-83')
  })

  it('drops links back into the same catalog and marks people round', () => {
    const [staff] = rows({
      type: 'staff',
      total: 1,
      list: [
        {
          malId: 5,
          name: 'Tanezaki, Atsumi',
          imageUrl: '/p.jpg',
          favorites: 10,
          voiceRoles: 185,
          credits: 3,
          birthday: null,
          kind: 'voice-actor',
        },
      ],
    })
    expect(staff).toMatchObject({ tag: 'VOICE ACTOR', isRound: true })
    expect(staff.href).toBeUndefined()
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
      href: '/anime/52991',
      thumb: 'poster',
      score: '9.24',
    })
  })
})
