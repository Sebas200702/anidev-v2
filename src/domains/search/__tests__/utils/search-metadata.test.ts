/**
 * Unit tests for the search page metadata builder.
 *
 * @module domains/search/__tests__/utils/search-metadata
 */
import { describe, expect, it } from 'vitest'
import { buildSearchMetadata } from '@search/utils/search-metadata'
import type { SearchUrlState } from '@search/utils/search-url'

const base: SearchUrlState = {
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
}

describe('buildSearchMetadata', () => {
  it('describes a keyword search', () => {
    const meta = buildSearchMetadata({ ...base, q: 'samurai' }, {}, 24)
    expect(meta.heading).toBe('Anime results for “samurai”')
    expect(meta.title).toBe('Anime results for “samurai” - AniDev')
    expect(meta.description).toContain('24')
  })

  it('names the year range', () => {
    const meta = buildSearchMetadata({ ...base, yearFrom: 2020 }, {}, 3)
    expect(meta.heading).toBe('Anime: 2020–Now')
  })

  it('names resolved facet labels, not slugs', () => {
    const meta = buildSearchMetadata(
      { ...base, genre: ['slice-of-life'], status: ['finished-airing'] },
      { genre: ['Slice of Life'], status: ['Finished Airing'] },
      10
    )
    expect(meta.heading).toBe('Anime: Slice of Life, Finished Airing')
  })

  it('adds the page number after page 1', () => {
    const meta = buildSearchMetadata({ ...base, q: 'a', page: 3 }, {}, 90)
    expect(meta.title).toBe('Anime results for “a” - Page 3 - AniDev')
  })

  it('falls back to the bare catalog heading', () => {
    expect(buildSearchMetadata(base, {}, 5).heading).toBe('Browse anime')
  })

  it('uses the catalog name for other types', () => {
    expect(
      buildSearchMetadata({ ...base, type: 'manga', q: 'berserk' }, {}, 2)
        .heading
    ).toBe('Manga results for “berserk”')
  })
})

describe('buildSearchMetadata — every catalog facet', () => {
  it('names the chip labels of any catalog', () => {
    const { heading } = buildSearchMetadata(
      {
        type: 'staff',
        genre: [],
        status: [],
        format: [],
        kind: ['voice-actor'],
        page: 1,
      },
      { all: ['Voice actor', 'Japanese'] },
      120
    )
    expect(heading).toBe('Staff: Voice actor, Japanese')
  })
})
