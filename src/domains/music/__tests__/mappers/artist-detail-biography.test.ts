/**
 * The artist's own biography and the facts the page draws.
 *
 * @module domains/music/__tests__/mappers/artist-detail-biography
 */
import { describe, expect, it, vi } from 'vitest'
import { buildProfileRows } from '@music/components/artist-details/profile-rows'
import { artistDetailFixture } from '@music/fixtures/artist-detail'
import type { ArtistDetailRow } from '@music/types'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: () => '/media/x',
}))

const { mapArtistDetail } = await import('@music/mappers/artist-detail')

const URL = 'https://en.wikipedia.org/wiki/Freddie_Mercury'

const about = (row: Partial<ArtistDetailRow>) =>
  mapArtistDetail({
    artist: {
      id: 1,
      name: 'Mizuki, Nana',
      malId: 81,
      staffName: 'Mizuki, Nana',
      about: 'Height: 153 cm\n\nStaff biography.',
      ...row,
    } as ArtistDetailRow,
    stats: { themes: 0, openings: 0, endings: 0 },
    years: [],
    animeTotal: 0,
  })

describe('artist biography', () => {
  it('shows the own biography with its source', () => {
    expect(about({ ownAbout: ' Own text. ', aboutUrl: URL })).toMatchObject({
      about: 'Own text.',
      aboutUrl: URL,
    })
  })

  it('needs no staff row for it', () => {
    const artist = about({ malId: null, ownAbout: 'Own.', aboutUrl: URL })
    expect(artist.about).toBe('Own.')
  })

  it.each([
    [{}],
    [{ ownAbout: '  ', aboutUrl: URL }],
    [{ ownAbout: 'Uncredited.', aboutUrl: null }],
    [{ ownAbout: 'Odd link.', aboutUrl: 'javascript:alert(1)' }],
  ])('falls back to the staff biography for %j', (row) => {
    expect(about(row)).toMatchObject({
      about: 'Staff biography.',
      aboutUrl: null,
    })
  })
})

describe('artist facts', () => {
  const kinds = [
    'occupation',
    'genre',
    'instrument',
    'label',
    'agency',
    'award',
    'alias',
  ]

  it('gives every kind but awards a labelled row', () => {
    const facts = Object.fromEntries(kinds.map((kind) => [kind, [`a ${kind}`]]))
    const values = buildProfileRows({ ...artistDetailFixture, facts }).map(
      (row) => row.value
    )
    // Awards have their own section.
    for (const kind of kinds.filter((kind) => kind !== 'award'))
      expect(values).toContain(`a ${kind}`)
  })
})
