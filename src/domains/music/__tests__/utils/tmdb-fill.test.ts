import { describe, expect, it, vi } from 'vitest'
import { artistDetailFixture } from '@music/fixtures/artist-detail'
import { fillArtistDetail } from '@music/utils/tmdb-fill'
import type { TmdbPerson } from '@people/types'

vi.mock('@config/env', () => ({ env: {} }))

const tmdb: TmdbPerson = {
  tmdbId: 9,
  imdbId: null,
  birthday: '1970-02-03',
  deathday: '2020-04-05',
  birthplace: 'Kyoto, Japan',
  aliases: ['Nana-chan'],
  homepage: null,
  biography: 'From TMDB.',
}

const bare = {
  ...artistDetailFixture,
  birthday: null,
  about: null,
  info: [],
  websites: [],
  facts: {},
}

describe('fillArtistDetail', () => {
  it('fills what is missing', () => {
    const { artist, isTmdbSourced } = fillArtistDetail(bare, tmdb)
    expect(isTmdbSourced).toBe(true)
    expect(artist).toMatchObject({
      birthday: 'Feb 3, 1970',
      deathDate: 'Apr 5, 2020',
      about: 'From TMDB.',
      info: [{ label: 'Hometown', value: 'Kyoto, Japan' }],
      facts: { alias: ['Nana-chan'] },
      websites: [
        { label: 'TMDB', href: 'https://www.themoviedb.org/person/9' },
      ],
    })
  })

  it('keeps every value of our own', () => {
    const own = {
      ...artistDetailFixture,
      deathDate: 'Jan 1, 2001',
      facts: { alias: ['Ours'] },
      websites: [
        { label: 'TMDB', href: 'https://www.themoviedb.org/person/1' },
      ],
    }
    expect(fillArtistDetail(own, tmdb)).toEqual({
      artist: own,
      isTmdbSourced: false,
    })
  })

  it('gives a group no birth or death date', () => {
    const { artist } = fillArtistDetail({ ...bare, kind: 'group' }, tmdb)
    expect(artist).toMatchObject({ birthday: bare.birthday, deathDate: null })
  })

  it('changes nothing without a row', () => {
    expect(fillArtistDetail(bare, null).artist).toBe(bare)
  })
})
