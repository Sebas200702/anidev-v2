import { describe, expect, it } from 'vitest'
import {
  buildInfoRows,
  formatAiredRange,
  getGenreIcon,
  getGenreLinks,
  getStudioLinks,
} from '@anime/components/anime-info-aside/helpers'
import { animeFullFixture } from '@anime/fixtures'
import { IconSwords, IconTag, IconWand } from '@tabler/icons-react'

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
        links: [{ name: 'Sunrise', href: '/search/anime/producer-14' }],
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

  it('shows duration alone while the episode count is unknown', () => {
    const rows = buildInfoRows({ ...animeFullFixture, episodes: 0 })
    expect(rows).toContainEqual({ label: 'Episodes', value: '24 min per ep' })
  })
})

describe('getStudioLinks', () => {
  it('keeps only studios and links them to the producer search', () => {
    expect(getStudioLinks(animeFullFixture.producers)).toEqual([
      { name: 'Sunrise', href: '/search/anime/producer-14' },
    ])
  })
})

describe('getGenreLinks', () => {
  it('sends themes to the name search, as the catalog has no theme filter', () => {
    expect(
      getGenreLinks({
        genres: [{ malId: 1, name: 'Action' }],
        themes: [{ malId: 50, name: 'Adult Cast' }],
      })
    ).toEqual([
      { name: 'Action', href: '/search/anime/genre-action' },
      { name: 'Adult Cast', href: '/search/anime/q-adult-cast' },
    ])
  })

  it('drops themes that repeat a genre', () => {
    const space = { malId: 29, name: 'Space' }
    const adultCast = { malId: 50, name: 'Adult Cast' }
    expect(
      getGenreLinks({ genres: [space, adultCast], themes: [adultCast, space] })
    ).toEqual([
      { name: 'Space', href: '/search/anime/genre-space' },
      { name: 'Adult Cast', href: '/search/anime/genre-adult-cast' },
    ])
  })

  it('merges genres and themes into search links', () => {
    expect(getGenreLinks(animeFullFixture)).toEqual([
      { name: 'Action', href: '/search/anime/genre-action' },
      { name: 'Award Winning', href: '/search/anime/genre-award-winning' },
      { name: 'Sci-Fi', href: '/search/anime/genre-sci-fi' },
      { name: 'Adult Cast', href: '/search/anime/q-adult-cast' },
      { name: 'Space', href: '/search/anime/q-space' },
    ])
  })
})

describe('getGenreIcon', () => {
  it('picks the glyph of a known genre or theme', () => {
    expect(getGenreIcon('Action')).toBe(IconSwords)
    expect(getGenreIcon('Fantasy')).toBe(IconWand)
  })

  it('falls back to a tag for names without a glyph', () => {
    expect(getGenreIcon('Avant Garde')).toBe(IconTag)
  })
})
