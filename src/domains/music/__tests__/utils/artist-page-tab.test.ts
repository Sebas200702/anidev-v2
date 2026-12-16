/**
 * Tests for the artist page tab helpers.
 *
 * @module domains/music/__tests__/utils/artist-page-tab
 */
import {
  buildArtistSlug,
  buildArtistTabHref,
  getAvailableArtistTabs,
  getPageCount,
  parseArtistPage,
  parseArtistTab,
} from '@music/utils/artist-page-tab'
import { describe, expect, it } from 'vitest'

describe('parseArtistTab', () => {
  it('accepts the known tabs only', () => {
    expect(parseArtistTab('voices')).toBe('voices')
    expect(parseArtistTab('music')).toBeUndefined()
    expect(parseArtistTab(undefined)).toBeUndefined()
  })
})

describe('parseArtistPage', () => {
  it('defaults to 1 and rejects non-canonical or out-of-range values', () => {
    expect(parseArtistPage(null)).toBe(1)
    expect(parseArtistPage('3')).toBe(3)
    expect(parseArtistPage('0')).toBeUndefined()
    expect(parseArtistPage('2.5')).toBeUndefined()
    expect(parseArtistPage('007')).toBeUndefined()
    expect(parseArtistPage('501')).toBeUndefined()
  })
})

describe('buildArtistTabHref', () => {
  it('maps overview to the bare URL and keeps page 1 out of the query', () => {
    const target = { id: 4214, slug: 'nana-mizuki' }

    expect(buildArtistTabHref({ ...target, tab: 'overview' })).toBe(
      '/artist/4214/nana-mizuki'
    )
    expect(buildArtistTabHref({ ...target, tab: 'songs', page: 1 })).toBe(
      '/artist/4214/nana-mizuki/songs'
    )
    expect(buildArtistTabHref({ ...target, tab: 'songs', page: 2 })).toBe(
      '/artist/4214/nana-mizuki/songs?page=2'
    )
  })
})

describe('buildArtistSlug', () => {
  it('slugifies the name and falls back for names without letters', () => {
    expect(buildArtistSlug('Nana Mizuki')).toBe('nana-mizuki')
    expect(buildArtistSlug('???')).toBe('artist')
  })
})

describe('getAvailableArtistTabs', () => {
  it('lists overview plus the tabs with items, with their counts', () => {
    expect(
      getAvailableArtistTabs({ songs: 95, anime: 0, voices: 187 })
    ).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'songs', label: 'Songs', count: 95 },
      { id: 'voices', label: 'Voice roles', count: 187 },
    ])
  })
})

describe('getPageCount', () => {
  it('rounds up', () => {
    expect(getPageCount(187, 24)).toBe(8)
    expect(getPageCount(0, 24)).toBe(0)
  })
})
