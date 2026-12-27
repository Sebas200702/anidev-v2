/**
 * Tests for the artist page copy helpers.
 *
 * @module domains/music/__tests__/components/artist-details-helpers
 */
import {
  buildArtistInfoRows,
  buildArtistKicker,
  buildArtistStat,
  buildArtistSubtitle,
  buildYearChartBars,
  getArtistPortrait,
} from '@music/components/artist-details/helpers'
import type { ArtistDetail } from '@music/types'
import { describe, expect, it } from 'vitest'

const artist: ArtistDetail = {
  id: 4214,
  name: 'Nana Mizuki',
  malId: 81,
  imageUrl: '/media/staff/81/poster/large',
  backdropUrl: null,
  birthday: 'Jan 21, 1980',
  bio: null,
  about: null,
  aboutUrl: null,
  person: null,
  kind: null,
  country: null,
  formed: null,
  websites: [],
  nameNative: null,
  deathDate: null,
  activeYears: null,
  facts: {},
  awards: [],
  members: [],
  memberOf: [],
  info: [
    { label: 'Hometown', value: 'Niihama, Ehime, Japan' },
    { label: 'Height', value: '153 cm' },
  ],
  links: [],
  themes: 95,
  openings: 44,
  endings: 51,
  anime: 68,
  years: [
    { year: 2010, themes: 2 },
    { year: 2011, themes: 7 },
  ],
  undatedThemes: 41,
}

const bare: ArtistDetail = {
  ...artist,
  malId: null,
  imageUrl: null,
  birthday: null,
  info: [],
  themes: 3,
  openings: 3,
  endings: 0,
  anime: 0,
  years: [],
}

describe('hero copy', () => {
  it('builds kicker, subtitle and stat from what is known', () => {
    expect(buildArtistKicker(artist, true)).toBe(
      'Artist · Anime music · Voice actor'
    )
    expect(buildArtistSubtitle(artist)).toBe(
      'Born Jan 21, 1980 · Niihama, Ehime, Japan'
    )
    expect(buildArtistStat(artist)).toEqual({
      label: 'Themes',
      value: '95',
      note: '44 OP · 51 ED · 68 anime',
    })
  })

  it('leaves out unknowns and zero parts', () => {
    expect(buildArtistKicker(bare, false)).toBe('Artist · Anime music')
    expect(buildArtistSubtitle(bare)).toBeUndefined()
    expect(buildArtistStat(bare)?.note).toBe('3 OP')
    expect(buildArtistStat({ ...bare, themes: 0 })).toBeUndefined()
    expect(getArtistPortrait(bare)).toBe('/placeholders/staff-photo.svg')
  })
})

describe('buildArtistInfoRows', () => {
  it('lists the facts, then the counts, linking the voice roles', () => {
    const rows = buildArtistInfoRows(artist, 187, '/artist/4214/x/voices')

    expect(rows.map(({ label }) => label)).toEqual([
      'Born',
      'Hometown',
      'Height',
      'Themes',
      'Anime',
      'Voice roles',
    ])
    expect(rows.find(({ label }) => label === 'Themes')?.value).toBe(
      '95 (44 OP, 51 ED)'
    )
    expect(rows.at(-1)).toEqual({
      label: 'Voice roles',
      value: '187 characters',
      href: '/artist/4214/x/voices',
    })
  })

  it('skips zero counts', () => {
    expect(
      buildArtistInfoRows(bare, 0, '/x').map(({ label }) => label)
    ).toEqual(['Themes'])
  })
})

describe('buildYearChartBars', () => {
  it('labels each column with its year', () => {
    expect(buildYearChartBars(artist)).toEqual([
      { label: '2010', value: 2 },
      { label: '2011', value: 7 },
    ])
  })
})

describe('profile rows', () => {
  it('leads with what the artist row and staff profile say', () => {
    const rows = buildArtistInfoRows(
      {
        ...artist,
        kind: 'group',
        country: 'Japan',
        formed: '2004',
        birthday: null,
        person: { malId: 81, name: 'Mizuki, Nana' },
      },
      0,
      '/voices'
    )
    expect(rows.slice(0, 4)).toEqual([
      { label: 'Type', value: 'Group' },
      { label: 'Formed', value: '2004' },
      { label: 'Country', value: 'Japan' },
      {
        label: 'Staff page',
        value: 'Nana Mizuki',
        href: '/staff/81/nana-mizuki',
      },
    ])
  })
})
