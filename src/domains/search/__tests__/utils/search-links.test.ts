/**
 * Unit tests for the search state transitions behind chips, tabs and paging.
 *
 * @module domains/search/__tests__/utils/search-links
 */
import { describe, expect, it } from 'vitest'
import {
  getPaginationItems,
  removeSearchFacet,
  switchSearchCatalog,
} from '@search/utils/search-links'
import type { SearchUrlState } from '@search/utils/search-url'

const state: SearchUrlState = {
  type: 'anime',
  q: 'samurai',
  genre: ['action', 'comedy'],
  status: ['finished-airing'],
  format: ['tv'],
  producer: [14, 2],
  year: 2004,
  season: 'fall',
  scoreMin: 7,
  sort: 'score',
  page: 3,
}

describe('removeSearchFacet', () => {
  it('drops one value of a multi-value facet and resets the page', () => {
    const next = removeSearchFacet(state, 'genre', 'action')
    expect(next.genre).toEqual(['comedy'])
    expect(next.page).toBe(1)
    expect(next.status).toEqual(['finished-airing'])
  })

  it('drops one producer id', () => {
    expect(removeSearchFacet(state, 'producer', '14').producer).toEqual([2])
  })

  it.each(['year', 'season', 'scoreMin'] as const)(
    'clears the scalar facet %s',
    (key) => {
      expect(removeSearchFacet(state, key)[key]).toBeUndefined()
    }
  )

  it('does not mutate the source state', () => {
    removeSearchFacet(state, 'genre', 'action')
    expect(state.genre).toEqual(['action', 'comedy'])
  })
})

describe('switchSearchCatalog', () => {
  it('keeps the query and drops everything anime-only', () => {
    expect(switchSearchCatalog(state, 'manga')).toEqual({
      type: 'manga',
      q: 'samurai',
      genre: [],
      status: [],
      format: [],
      page: 1,
    })
  })
})

describe('getPaginationItems', () => {
  it.each([
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [1, 20, [1, 2, 'gap', 20]],
    [5, 20, [1, 'gap', 4, 5, 6, 'gap', 20]],
    [20, 20, [1, 'gap', 19, 20]],
    [3, 5, [1, 2, 3, 4, 5]],
  ])('page %i of %i', (page, count, expected) => {
    expect(getPaginationItems(page, count)).toEqual(expected)
  })
})

describe('image search links (S27)', () => {
  const img =
    'auto-eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'
  const imageState: SearchUrlState = {
    type: 'anime',
    img,
    genre: ['action'],
    status: [],
    format: ['tv'],
    sort: 'score',
    page: 3,
  }

  it('the anime tab keeps the image', () => {
    expect(switchSearchCatalog(imageState, 'anime')).toMatchObject({
      type: 'anime',
      img,
      genre: [],
      page: 1,
    })
  })

  it('another catalog leaves the image behind', () => {
    expect(switchSearchCatalog(imageState, 'manga').img).toBeUndefined()
  })

  it('chip removal keeps the image', () => {
    expect(removeSearchFacet(imageState, 'genre', 'action').img).toBe(img)
  })
})
