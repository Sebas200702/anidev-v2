/**
 * Unit tests for the `/search` landing links.
 *
 * @module domains/search/__tests__/components/search-landing-links
 */
import {
  toCatalogTiles,
  toGenreLinks,
  toRecentLinks,
} from '@search/components/search-landing/links'
import { buildSearchPath } from '@search/utils/search-url'
import { describe, expect, it } from 'vitest'

const base = { genre: [], status: [], format: [], page: 1 }

describe('toRecentLinks', () => {
  it('links known scopes and falls back to all', () => {
    const links = toRecentLinks([
      { scope: 'manga', query: 'berserk' },
      { scope: 'bogus', query: 'naruto' },
    ] as never)
    expect(links).toEqual([
      {
        label: 'berserk',
        scope: 'Manga',
        href: buildSearchPath({ ...base, type: 'manga', q: 'berserk' }),
      },
      {
        label: 'naruto',
        scope: 'All',
        href: buildSearchPath({ ...base, type: 'all', q: 'naruto' }),
      },
    ])
  })
})

describe('toCatalogTiles', () => {
  it('labels each catalog with its count and unit when known', () => {
    const tiles = toCatalogTiles([
      { type: 'music', total: 30561 },
      { type: 'staff', total: null },
    ] as never)
    expect(tiles[0]).toEqual({
      type: 'music',
      label: 'Music',
      href: buildSearchPath({ ...base, type: 'music' }),
      count: '30,561 songs',
    })
    expect(tiles[1].count).toBeUndefined()
    expect(tiles[1].href).toBe(buildSearchPath({ ...base, type: 'staff' }))
  })
})

describe('toGenreLinks', () => {
  it('links anime genre pages with formatted counts', () => {
    expect(toGenreLinks([{ name: 'Slice of Life', count: 1234 }])).toEqual([
      {
        label: 'Slice of Life',
        count: '1,234',
        href: buildSearchPath({
          ...base,
          type: 'anime',
          genre: ['slice-of-life'],
        }),
      },
    ])
  })
})
