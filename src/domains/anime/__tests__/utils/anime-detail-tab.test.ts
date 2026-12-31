import { describe, expect, it } from 'vitest'
import {
  buildAnimeTabHref,
  buildAnimeTabPartialHref,
  getAvailableTabs,
  isAnimeTabAvailable,
  matchAnimeTabHref,
  parseAnimeDetailTab,
  summarizeItems,
} from '@anime/utils/anime-detail-tab'
import {
  animeCharactersFixture,
  animeEpisodesFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
  animeStaffFixture,
} from '@anime/fixtures'

const anime = { malId: 1, slug: 'cowboy-bebop' }

const fullInput = {
  full: animeFullFixture,
  episodes: animeEpisodesFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
}

describe('parseAnimeDetailTab', () => {
  it('accepts every known tab', () => {
    for (const tab of [
      'overview',
      'characters',
      'staff',
      'music',
      'media',
      'related',
    ]) {
      expect(parseAnimeDetailTab(tab)).toBe(tab)
    }
  })

  it('rejects unknown, missing and differently cased segments', () => {
    expect(parseAnimeDetailTab('bogus')).toBeUndefined()
    expect(parseAnimeDetailTab(undefined)).toBeUndefined()
    expect(parseAnimeDetailTab('Characters')).toBeUndefined()
    expect(parseAnimeDetailTab('toString')).toBeUndefined()
  })
})

describe('buildAnimeTabHref', () => {
  it('maps overview to the bare canonical URL', () => {
    expect(buildAnimeTabHref({ ...anime, tab: 'overview' })).toBe(
      '/anime/1/cowboy-bebop'
    )
  })

  it('appends the tab segment for the other tabs', () => {
    expect(buildAnimeTabHref({ ...anime, tab: 'music' })).toBe(
      '/anime/1/cowboy-bebop/music'
    )
  })
})

describe('non-ASCII slugs', () => {
  const target = { malId: 28977, slug: 'gintama°' }

  it('percent-encodes the slug as UTF-8 in tab and partial URLs', () => {
    expect(buildAnimeTabHref({ ...target, tab: 'overview' })).toBe(
      '/anime/28977/gintama%C2%B0'
    )
    expect(buildAnimeTabPartialHref({ ...target, tab: 'music' })).toMatch(
      /\/28977\/gintama%C2%B0\/music$/
    )
  })

  it('matches the encoded pathname the browser reports', () => {
    expect(matchAnimeTabHref('/anime/28977/gintama%C2%B0/music', target)).toBe(
      'music'
    )
  })
})

describe('buildAnimeTabPartialHref', () => {
  it('points at the partial route, overview included', () => {
    expect(buildAnimeTabPartialHref({ ...anime, tab: 'overview' })).toBe(
      '/partials/anime/1/cowboy-bebop/overview'
    )
    expect(buildAnimeTabPartialHref({ ...anime, tab: 'staff' })).toBe(
      '/partials/anime/1/cowboy-bebop/staff'
    )
  })
})

describe('matchAnimeTabHref', () => {
  it('matches the same tabs under a language prefix', () => {
    const anime = { malId: 1, slug: 'cowboy-bebop' }
    expect(matchAnimeTabHref('/es/anime/1/cowboy-bebop/staff', anime)).toBe(
      'staff'
    )
  })

  it('recognises the tab URLs of the same anime', () => {
    expect(matchAnimeTabHref('/anime/1/cowboy-bebop', anime)).toBe('overview')
    expect(matchAnimeTabHref('/anime/1/cowboy-bebop/', anime)).toBe('overview')
    expect(matchAnimeTabHref('/anime/1/cowboy-bebop/staff', anime)).toBe(
      'staff'
    )
  })

  it('ignores other anime, unknown tabs and unrelated paths', () => {
    expect(
      matchAnimeTabHref('/anime/2/cowboy-bebop/staff', anime)
    ).toBeUndefined()
    expect(
      matchAnimeTabHref('/anime/1/cowboy-bebop/bogus', anime)
    ).toBeUndefined()
    expect(
      matchAnimeTabHref('/anime/1/cowboy-bebop/overview', anime)
    ).toBeUndefined()
    expect(matchAnimeTabHref('/search', anime)).toBeUndefined()
  })
})

describe('getAvailableTabs', () => {
  it('lists every tab in order when all data is present', () => {
    expect(getAvailableTabs(fullInput)).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'episodes', label: 'Episodes' },
      { id: 'characters', label: 'Characters' },
      { id: 'staff', label: 'Staff' },
      { id: 'music', label: 'Music' },
      { id: 'media', label: 'Media' },
      { id: 'related', label: 'Related' },
    ])
  })

  it('keeps overview even without a synopsis and drops empty sources', () => {
    const full = {
      ...animeFullFixture,
      synopsis: ' ',
      music: { openings: [], endings: [] },
    }
    expect(
      getAvailableTabs({
        full,
        episodes: { list: [], total: 0 },
        characters: null,
        staff: [],
        media: null,
        related: [],
      }).map(({ id }) => id)
    ).toEqual(['overview'])
  })
})

describe('isAnimeTabAvailable', () => {
  it('is true only for tabs that have data', () => {
    const tabs = getAvailableTabs({ ...fullInput, staff: null })
    expect(isAnimeTabAvailable('characters', tabs)).toBe(true)
    expect(isAnimeTabAvailable('staff', tabs)).toBe(false)
  })
})

describe('summarizeItems', () => {
  it('keeps the first items and reports the total', () => {
    expect(summarizeItems([1, 2, 3, 4], 2)).toEqual({
      shown: [1, 2],
      total: 4,
      hasMore: true,
    })
  })

  it('shows everything without a limit or when it fits', () => {
    expect(summarizeItems([1, 2], undefined)).toEqual({
      shown: [1, 2],
      total: 2,
      hasMore: false,
    })
    expect(summarizeItems([1, 2], 5).hasMore).toBe(false)
  })
})
