import { describe, expect, it } from 'vitest'
import {
  buildInfoRows,
  formatAiredRange,
  getTagLinks,
  getStudioLinks,
} from '@anime/components/anime-info-aside/helpers'
import { animeFullFixture } from '@anime/fixtures'

describe('formatAiredRange', () => {
  it('formats both ends as Mon YYYY', () => {
    expect(
      formatAiredRange('1998-04-03T00:00:00.000Z', '1999-04-24T00:00:00.000Z')
    ).toBe('Apr 1998 – Apr 1999')
  })

  it('collapses a single-month run', () => {
    expect(
      formatAiredRange('2001-09-01T00:00:00.000Z', '2001-09-01T00:00:00.000Z')
    ).toBe('Sep 2001')
  })

  it('marks an open end with ?', () => {
    expect(formatAiredRange('2023-10-06T00:00:00.000Z', null)).toBe(
      'Oct 2023 – ?'
    )
  })

  it('returns undefined without a start or with an invalid date', () => {
    expect(formatAiredRange(null, null)).toBeUndefined()
    expect(formatAiredRange(null, '1999-04-24')).toBeUndefined()
    expect(formatAiredRange('not-a-date', null)).toBeUndefined()
  })
})

describe('buildInfoRows', () => {
  it('builds every known row in order', () => {
    expect(buildInfoRows(animeFullFixture)).toEqual([
      { label: 'Type', value: 'TV' },
      { label: 'Episodes', value: '26 · 24 min per ep' },
      { label: 'Status', value: 'Finished Airing' },
      { label: 'Aired', value: 'Apr 1998 – Apr 1999' },
      { label: 'Season', value: 'Spring 1998' },
      {
        label: 'Studio',
        value: 'Sunrise',
        links: [{ name: 'Sunrise', href: '/studio/14/sunrise' }],
      },
      { label: 'Source', value: 'Original' },
      { label: 'Rating', value: 'R - 17+ (violence & profanity)' },
    ])
  })

  it('links the source to its manga page when one is known', () => {
    const rows = buildInfoRows(
      { ...animeFullFixture, source: 'Manga' },
      { sourceMangaHref: '/manga/2' }
    )
    expect(rows.find(({ label }) => label === 'Source')).toEqual({
      label: 'Source',
      value: 'Manga',
      links: [{ name: 'Manga', href: '/manga/2' }],
    })
  })

  it('omits unknown, empty, null and zero values', () => {
    const rows = buildInfoRows({
      ...animeFullFixture,
      type: 'Unknown',
      episodes: 0,
      duration: null,
      status: '',
      airedFrom: null,
      season: 'Unknown',
      source: null,
      rating: 'Unknown',
      producers: [],
    })
    expect(rows).toEqual([])
  })

  it('hides every row whose value is null', () => {
    const rows = buildInfoRows({
      ...animeFullFixture,
      type: 'Unknown',
      episodes: null,
      duration: null,
      status: '',
      airedFrom: null,
      season: null,
      source: null,
      rating: null,
      producers: [],
    })
    expect(rows).toEqual([])
  })

  it('shows duration alone while the episode count is unknown', () => {
    const rows = buildInfoRows({ ...animeFullFixture, episodes: 0 })
    expect(rows).toContainEqual({ label: 'Episodes', value: '24 min per ep' })
  })
})

describe('getStudioLinks', () => {
  it('keeps only studios and links them to the studio page', () => {
    expect(getStudioLinks(animeFullFixture.producers)).toEqual([
      { name: 'Sunrise', href: '/studio/14/sunrise' },
    ])
  })
})

describe('getTagLinks', () => {
  it('links genres and themes to the genre facet', () => {
    expect(getTagLinks(animeFullFixture.genres, 'genre')).toEqual([
      { name: 'Action', href: '/search/anime/genre-action' },
      { name: 'Award Winning', href: '/search/anime/genre-award-winning' },
      { name: 'Sci-Fi', href: '/search/anime/genre-sci-fi' },
    ])
  })

  it('links demographics to the demo facet and drops repeated ids', () => {
    const seinen = { malId: 42, name: 'Seinen' }
    expect(getTagLinks([seinen, seinen], 'demo')).toEqual([
      { name: 'Seinen', href: '/search/anime/demo-seinen' },
    ])
  })
})

describe('formatAiredRange of an unconfirmed premiere', () => {
  const jan = '2027-01-01T00:00:00.000Z'
  const oct = '2026-10-01T00:00:00.000Z'

  it('says the date or the day is still to be announced', () => {
    expect(formatAiredRange(jan, null, 'Not yet aired')).toBe('2027 (date TBA)')
    expect(formatAiredRange(oct, null, 'Not yet aired')).toBe(
      'Oct 2026 (day TBA)'
    )
  })

  it('prints a movie that ends the day it starts once', () => {
    expect(formatAiredRange(oct, oct, 'Not yet aired')).toBe(
      'Oct 2026 (day TBA)'
    )
  })
})
