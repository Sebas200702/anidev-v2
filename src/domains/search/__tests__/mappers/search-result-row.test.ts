/**
 * Unit tests for the non-anime search result rows.
 *
 * @module domains/search/__tests__/mappers/search-result-row
 */
import { describe, expect, it } from 'vitest'
import { mapSearchResultRows } from '@search/mappers/search-result-row'
import type { CatalogSearchResult } from '@search/services/catalog-search'

describe('mapSearchResultRows', () => {
  it('maps manga with type, year and score', () => {
    const result = {
      type: 'manga',
      total: 1,
      list: [
        {
          malId: 2,
          title: 'Berserk',
          type: 'Manga',
          year: 1989,
          status: 'Publishing',
          score: 9.47,
          chapters: null,
          imageUrl: '/media/a.jpg',
          smallImageUrl: '/media/a-s.jpg',
          altImageText: 'Berserk cover',
        },
      ],
    } as CatalogSearchResult
    expect(mapSearchResultRows(result)).toEqual([
      {
        key: 'manga-2',
        title: 'Berserk',
        meta: 'Manga · 1989 · ★ 9.47',
        imageUrl: '/media/a-s.jpg',
      },
    ])
  })

  it('maps music with the type code and artists', () => {
    const result = {
      type: 'music',
      total: 1,
      list: [
        {
          id: 7,
          title: 'Tank!',
          type: 'opening',
          typeCode: 'OP',
          artists: [
            { name: 'Seatbelts', malId: 1 },
            { name: 'Yoko Kanno', malId: 2 },
          ],
        },
      ],
    } as CatalogSearchResult
    expect(mapSearchResultRows(result)).toEqual([
      {
        key: 'music-7',
        title: 'Tank!',
        meta: 'OP · Seatbelts, Yoko Kanno',
      },
    ])
  })

  it('maps characters with kanji name and favorites', () => {
    const result = {
      type: 'characters',
      total: 1,
      list: [
        {
          malId: 9,
          name: 'Spike Spiegel',
          nameKanji: 'スパイク',
          imageUrl: '/media/c.jpg',
          favorites: 1200,
        },
      ],
    } as CatalogSearchResult
    expect(mapSearchResultRows(result)).toEqual([
      {
        key: 'characters-9',
        title: 'Spike Spiegel',
        meta: 'スパイク · 1200 favorites',
        imageUrl: '/media/c.jpg',
      },
    ])
  })

  it('returns no rows for the anime catalog (it renders cards)', () => {
    expect(mapSearchResultRows({ type: 'anime', total: 0, list: [] })).toEqual(
      []
    )
  })
})
