/**
 * Unit tests for the quick-search row mapping and links.
 *
 * @module shared/__tests__/components/quick-search-rows
 */
import { describe, expect, it } from 'vitest'
import {
  buildFullSearchHref,
  getMinQueryLength,
  toQuickRows,
} from '@components/quick-search/rows'

describe('toQuickRows', () => {
  it('maps anime to a detail link with type, year and score', () => {
    const rows = toQuickRows('anime', [
      {
        malId: 205,
        title: 'Samurai Champloo',
        type: 'TV',
        year: 2004,
        score: 8.52,
        smallImageUrl: '/media/s.jpg',
        imageUrl: '/media/l.jpg',
      },
    ])
    expect(rows).toEqual([
      {
        id: 'anime-205',
        title: 'Samurai Champloo',
        meta: 'TV · 2004',
        score: '8.52',
        imageUrl: '/media/s.jpg',
        href: '/anime/205',
      },
    ])
  })

  it('omits an unknown year and a missing score', () => {
    const [row] = toQuickRows('anime', [
      {
        malId: 1,
        title: 'X',
        type: 'OVA',
        year: 0,
        score: null,
        smallImageUrl: '',
      },
    ])
    expect(row.meta).toBe('OVA')
    expect(row.score).toBeUndefined()
    expect(row.imageUrl).toBeUndefined()
  })

  it('sends manga hits to their full-search tab (no detail page yet)', () => {
    const [row] = toQuickRows('manga', [
      {
        malId: 2,
        title: 'Berserk',
        type: 'Manga',
        year: 1989,
        score: 9.47,
        smallImageUrl: '/m.jpg',
      },
    ])
    expect(row.href).toBe('/search?q=Berserk&type=manga')
    expect(row.meta).toBe('Manga · 1989')
  })

  it('maps music with the type code and artist names', () => {
    const [row] = toQuickRows('music', [
      {
        id: 7,
        title: 'Tank!',
        typeCode: 'OP',
        artists: [{ name: 'Seatbelts' }, { name: 'Yoko Kanno' }],
      },
    ])
    expect(row.meta).toBe('OP · Seatbelts, Yoko Kanno')
    expect(row.href).toBe('/search?q=Tank%21&type=music')
  })

  it('maps characters by name', () => {
    const [row] = toQuickRows('characters', [
      {
        malId: 9,
        name: 'Spike Spiegel',
        nameKanji: 'スパイク',
        imageUrl: '/c.jpg',
      },
    ])
    expect(row.title).toBe('Spike Spiegel')
    expect(row.meta).toBe('スパイク')
    expect(row.imageUrl).toBe('/c.jpg')
  })

  it('skips malformed entries instead of throwing', () => {
    expect(
      toQuickRows('anime', [
        null,
        'x',
        {},
        {
          malId: 3,
          title: 'Ok',
          type: 'TV',
          year: 1,
          score: 1,
          smallImageUrl: '',
        },
      ])
    ).toHaveLength(1)
  })
})

describe('buildFullSearchHref', () => {
  it('encodes the query for the legacy redirect', () => {
    expect(buildFullSearchHref('cowboy bebop', 'anime')).toBe(
      '/search?q=cowboy+bebop&type=anime'
    )
  })

  it('drops an empty query', () => {
    expect(buildFullSearchHref('  ', 'music')).toBe('/search?type=music')
  })
})

describe('getMinQueryLength', () => {
  it('needs 2 characters for characters, 1 otherwise', () => {
    expect(getMinQueryLength('characters')).toBe(2)
    expect(getMinQueryLength('anime')).toBe(1)
  })
})
