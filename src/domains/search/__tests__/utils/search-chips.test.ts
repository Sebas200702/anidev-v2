/**
 * Unit tests for the active-filter chips of the search page.
 *
 * @module domains/search/__tests__/utils/search-chips
 */
import { describe, expect, it } from 'vitest'
import { buildSearchChips } from '@search/utils/search-links'
import type { SearchUrlState } from '@search/utils/search-url'

const state = (over: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 3,
  ...over,
})

describe('buildSearchChips', () => {
  it('labels resolved facets with their stored names', () => {
    expect(
      buildSearchChips(state({ genre: ['slice-of-life'], demo: ['shounen'] }), {
        genre: ['Slice of Life'],
        demographic: ['Shounen'],
      })
    ).toMatchObject([
      { label: 'Slice of Life', href: '/search/anime/demo-shounen' },
      { label: 'Shounen', href: '/search/anime/genre-slice-of-life' },
    ])
  })

  it('shows one removable chip for a year range', () => {
    const labelOf = (over: Partial<SearchUrlState>) =>
      buildSearchChips(state(over), {})[0]
    expect(labelOf({ yearFrom: 2020 })).toMatchObject({
      label: '2020–Now',
      facet: 'Years',
      href: '/search/anime',
    })
    expect(
      labelOf({ yearFrom: 2013, yearTo: 2019, genre: ['drama'] }).label
    ).toBe('Drama')
    expect(labelOf({ yearTo: 2012 }).label).toBe('…–2012')
    const both = buildSearchChips(
      state({ type: 'manga', yearFrom: 2013, yearTo: 2019, year: 2015 }),
      {}
    )
    expect(both.map(({ label }) => label)).toEqual(['2015', '2013–2019'])
    expect(both[1].href).toBe('/search/manga/year-2015')
  })

  it('labels closed vocabularies and numbers', () => {
    const chips = buildSearchChips(
      state({
        type: 'staff',
        kind: ['voice-actor'],
        lang: ['japanese'],
        decade: 1990,
        sort: 'name',
      }),
      { language: ['Japanese'] }
    )
    expect(chips.map(({ label }) => label)).toEqual([
      'Voice actor',
      'Japanese',
      'Born in the 1990s',
    ])
    expect(chips[0].href).toBe(
      '/search/staff/lang-japanese/decade-1990/sort-name'
    )
  })

  it('names studio and magazine ids, minimums and providers', () => {
    expect(
      buildSearchChips(
        state({ type: 'magazines', status: ['publishing'], min: 10 }),
        {}
      ).map(({ label }) => label)
    ).toEqual(['Publishing now', '10+ titles'])
    expect(
      buildSearchChips(
        state({ type: 'artists', format: ['op'], listen: ['apple'], min: 5 }),
        {}
      ).map(({ label }) => label)
    ).toEqual(['Sings OP', 'On Apple Music', '5+ songs'])
    expect(buildSearchChips(state({ producer: [11] }), {})[0]).toMatchObject({
      label: 'Studio #11',
      href: '/search/anime',
    })
  })
})

describe('buildSearchChips — company names', () => {
  it('labels studio ids with their resolved names', () => {
    const chips = buildSearchChips(
      {
        type: 'anime',
        genre: [],
        status: [],
        format: [],
        producer: [11],
        page: 1,
      },
      { producer: ['Madhouse'] }
    )
    expect(chips.map(({ label }) => label)).toEqual(['Madhouse'])
  })
})

describe('buildSearchChips — facet prefixes', () => {
  it('names the facet of each chip and a short value', () => {
    const chips = buildSearchChips(
      {
        type: 'anime',
        genre: [],
        status: [],
        format: ['tv'],
        producer: [11],
        scoreMin: 8.5,
        page: 1,
      },
      { type: ['TV'], producer: ['Madhouse'] }
    )
    expect(chips.map(({ facet, value }) => `${facet}:${value}`)).toEqual([
      'Studio:Madhouse',
      'Format:TV',
      'Score:8.5+',
    ])
  })
})

describe('buildSearchChips — unresolved formats', () => {
  it('names title formats, not song types, when labels are missing', () => {
    const labels = (type: 'anime' | 'manga' | 'music', format: string[]) =>
      buildSearchChips(
        { type, genre: [], status: [], format, page: 1 },
        {}
      ).map(({ label }) => label)
    expect(labels('anime', ['tv', 'movie'])).toEqual(['TV', 'Movie'])
    expect(labels('manga', ['light-novel'])).toEqual(['Light novel'])
    expect(labels('music', ['op', 'ed'])).toEqual(['Openings', 'Endings'])
  })
})
