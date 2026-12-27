import { describe, expect, it } from 'vitest'
import { personProfileFixture } from '@people/showcase/fixtures-profile'
import type { TmdbPerson } from '@people/types'
import { fillPersonProfile } from '@people/utils/tmdb-fill'

const tmdb: TmdbPerson = {
  tmdbId: 9,
  imdbId: 'nm0000009',
  birthday: '1970-02-03',
  deathday: '2020-04-05',
  birthplace: 'Kyoto, Japan',
  aliases: ['Nana-chan'],
  homepage: 'https://tmdb.example/home',
  biography: 'From TMDB.',
}

const bare = {
  ...personProfileFixture,
  birthday: null,
  deathDate: null,
  birthplace: null,
  about: null,
  links: [],
  facts: {},
}

describe('fillPersonProfile', () => {
  it('fills what is missing', () => {
    const { profile, isTmdbSourced } = fillPersonProfile(bare, tmdb)
    expect(isTmdbSourced).toBe(true)
    expect(profile).toMatchObject({
      birthday: '1970-02-03',
      deathDate: '2020-04-05',
      birthplace: 'Kyoto, Japan',
      about: 'From TMDB.',
      facts: { alias: ['Nana-chan'] },
    })
    expect(profile.links.map(({ label }) => label)).toEqual([
      'Official website',
      'IMDb',
      'TMDB',
    ])
  })

  it('keeps every value of our own', () => {
    const own = {
      ...personProfileFixture,
      deathDate: '2001',
      about: 'Ours.',
      facts: { alias: ['Ours'] },
      links: [
        { label: 'Official website', href: 'https://ours.example/' },
        { label: 'IMDb', href: 'https://www.imdb.com/name/nm1/' },
        { label: 'TMDB', href: 'https://www.themoviedb.org/person/1' },
      ],
    }
    expect(fillPersonProfile(own, tmdb)).toEqual({
      profile: own,
      isTmdbSourced: false,
    })
  })

  it('does not add aliases over names we already list', () => {
    const { profile } = fillPersonProfile(bare, tmdb, { hasNames: true })
    expect(profile.facts.alias).toBeUndefined()
  })

  it('keeps a birthplace stated by the biography', () => {
    const { profile } = fillPersonProfile(
      { ...bare, about: 'Birthplace: Osaka' },
      tmdb
    )
    expect(profile.birthplace).toBeNull()
    expect(profile.about).toBe('Birthplace: Osaka\n\nFrom TMDB.')
  })

  it('changes nothing without a row', () => {
    expect(fillPersonProfile(bare, null)).toEqual({
      profile: bare,
      isTmdbSourced: false,
    })
  })
})
