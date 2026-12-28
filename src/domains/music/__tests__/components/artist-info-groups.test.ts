import { describe, expect, it } from 'vitest'
import { buildArtistInfoGroups } from '@music/components/artist-details/helpers'
import type { ArtistDetail } from '@music/types'

const artist = {
  id: 1,
  name: 'LiSA',
  kind: 'person',
  country: 'Japan',
  birthday: null,
  formed: null,
  deathDate: null,
  activeYears: null,
  person: { malId: 9, name: 'LiSA' },
  facts: { genre: ['J-pop'], label: ['Sacra Music'] },
  info: [{ label: 'Hometown', value: 'Gifu' }],
  websites: [{ label: 'Official website', href: 'https://lisa.example' }],
  links: [],
  themes: 12,
  openings: 8,
  endings: 4,
  anime: 9,
} as unknown as ArtistDetail

describe('buildArtistInfoGroups', () => {
  const groups = buildArtistInfoGroups(artist, 3, '/artist/1/lisa/voices')
  const out = JSON.stringify(groups)

  it('splits facts, genres and links', () => {
    expect(groups.map(({ title }) => title)).toEqual([
      'Details',
      'Genres',
      'Links',
    ])
    expect(out).toContain('Gifu')
    expect(out).toContain('{"name":"J-pop"}')
    expect(out).toContain('/artist/1/lisa/voices')
    expect(out).toContain('/staff/9/')
  })

  it('leaves the catalog counts to the hero', () => {
    expect(out).not.toContain('"label":"Themes"')
    expect(out).not.toContain('"label":"Anime"')
  })
})
