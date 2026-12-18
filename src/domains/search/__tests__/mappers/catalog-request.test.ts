/**
 * Unit tests for the search-state → catalog request mapper: title catalogs
 * (anime, manga, music).
 *
 * @module domains/search/__tests__/mappers/catalog-request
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
  it('maps anime facets, defaulting to relevance with a query', () => {
    const request = mapCatalogRequest(
      state({ q: 'frieren', producer: [11, 14], scoreMin: 8.5, page: 2 }),
      { genre: ['Drama'], type: ['TV'], demographic: ['Shounen'] },
      LIMIT
    )
    expect(request).toEqual({
      type: 'anime',
      params: {
        query: 'frieren',
        genre: ['Drama'],
        type: ['TV'],
        demographic: ['Shounen'],
        producer: '11,14',
        scoreMin: 8.5,
        sort: 'relevance',
        page: 2,
        limit: LIMIT,
      },
    })
  })

  it('maps manga facets to comma lists and drops relevance', () => {
    const request = mapCatalogRequest(
      state({
        type: 'manga',
        magazine: [83],
        year: 2020,
        sort: 'relevance',
        q: 'x',
      }),
      { genre: ['Drama', 'Fantasy'], status: ['finished'] },
      LIMIT
    )
    expect(request).toEqual({
      type: 'manga',
      params: {
        query: 'x',
        genre: 'Drama,Fantasy',
        status: 'finished',
        magazine: '83',
        year: 2020,
        page: 1,
        limit: LIMIT,
      },
    })
  })

  it('forwards the year range for anime, manga and music', () => {
    for (const type of ['anime', 'manga', 'music'] as const) {
      const request = mapCatalogRequest(
        state({ type, yearFrom: 2020, yearTo: 2025 }),
        {},
        LIMIT
      )
      expect(request.params).toMatchObject({ yearFrom: 2020, yearTo: 2025 })
    }
  })

  it('maps music: one theme type, providers, year', () => {
    expect(
      mapCatalogRequest(
        state({
          type: 'music',
          format: ['op'],
          listen: ['spotify'],
          year: 2023,
        }),
        {},
        LIMIT
      )
    ).toEqual({
      type: 'music',
      params: {
        type: 'OP',
        provider: 'spotify',
        year: 2023,
        page: 1,
        limit: LIMIT,
      },
    })
    const both = mapCatalogRequest(
      state({ type: 'music', format: ['ed', 'op'] }),
      {},
      LIMIT
    )
    expect(both.params).not.toHaveProperty('type')
  })
})
