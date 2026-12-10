/**
 * Unit tests for the search-state → catalog request mapper: people and
 * company catalogs.
 *
 * @module domains/search/__tests__/mappers/catalog-request-people
 */
import { describe, expect, it } from 'vitest'
import { mapCatalogRequest } from '@search/mappers/catalog-request'
import type { CatalogState } from '@search/mappers/catalog-request'

const state = (over: Partial<CatalogState>): CatalogState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

const LIMIT = 24

describe('mapCatalogRequest', () => {
  it('maps characters and staff people filters', () => {
    expect(
      mapCatalogRequest(
        state({ type: 'characters', role: ['main'], sort: 'favorites' }),
        { language: ['Japanese'] },
        LIMIT
      )
    ).toEqual({
      type: 'characters',
      params: {
        role: ['Main'],
        language: ['Japanese'],
        sort: 'favorites',
        page: 1,
        limit: LIMIT,
      },
    })
    expect(
      mapCatalogRequest(
        state({
          type: 'staff',
          q: 'tanezaki',
          kind: ['voice-actor'],
          decade: 1990,
        }),
        {},
        LIMIT
      )
    ).toEqual({
      type: 'staff',
      params: {
        query: 'tanezaki',
        kind: 'voice-actor',
        decade: 1990,
        page: 1,
        limit: LIMIT,
      },
    })
  })

  it('maps artists, studios and magazines', () => {
    expect(
      mapCatalogRequest(
        state({ type: 'artists', format: ['ed'], min: 10, listen: ['apple'] }),
        {},
        LIMIT
      ).params
    ).toEqual({
      type: 'ED',
      minSongs: 10,
      provider: ['apple'],
      page: 1,
      limit: LIMIT,
    })
    expect(
      mapCatalogRequest(
        state({
          type: 'studios',
          role: ['studio'],
          min: 50,
          decade: 1970,
          sort: 'titles',
        }),
        {},
        LIMIT
      ).params
    ).toEqual({
      role: ['studio'],
      minTitles: 50,
      decade: 1970,
      sort: 'titles',
      page: 1,
      limit: LIMIT,
    })
    expect(
      mapCatalogRequest(
        state({ type: 'magazines', status: ['publishing'], min: 10 }),
        {},
        LIMIT
      ).params
    ).toEqual({ active: true, minTitles: 10, page: 1, limit: LIMIT })
  })
})
