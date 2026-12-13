/**
 * Tests for the artist detail mapper helpers and {@link mapArtistDetail}.
 *
 * @module domains/music/__tests__/mappers/artist-detail
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({
    entity,
    entity_id,
  }: {
    entity: string
    entity_id: number
  }) => `/media/${entity}/${entity_id}`,
}))

const { buildYearBars, mapArtistDetail } = await import(
  '@music/mappers/artist-detail'
)

const ABOUT = [
  'Birth name: Nana Kondou (近藤奈々)',
  'Hometown: Niihama, Ehime, Japan',
  'Blood type: O',
  'Height: 153 cm',
  'Hobbies: music, making sweets',
  '',
  'Her singing style comes from singing Enka: since she was young.',
  '',
  'Profile: StarCrew',
  'X: @NM_NANAPARTY',
  'Instagram: @nanamizuki_nm7',
  'YouTube: @mizuki_nana',
].join('\n')

describe('buildYearBars', () => {
  it('fills the years between the first and the last and counts the undated', () => {
    const { years, undatedThemes } = buildYearBars([
      { year: 2008, themes: 3 },
      { year: 2011, themes: 7 },
      { year: null, themes: 41 },
    ])

    expect(years).toEqual([
      { year: 2008, themes: 3 },
      { year: 2009, themes: 0 },
      { year: 2010, themes: 0 },
      { year: 2011, themes: 7 },
    ])
    expect(undatedThemes).toBe(41)
  })

  it('has no columns when every theme is undated', () => {
    expect(buildYearBars([{ year: null, themes: 5 }])).toEqual({
      years: [],
      undatedThemes: 5,
    })
  })
})

describe('mapArtistDetail', () => {
  const stats = { themes: 95, openings: 44, endings: 51 }

  it('maps a linked artist with portrait, backdrop, facts and counts', () => {
    const detail = mapArtistDetail({
      artist: {
        id: 4214,
        name: 'Nana Mizuki',
        malId: 81,
        birthday: '1980-01-21',
        about: ABOUT,
      },
      stats,
      years: [{ year: 2011, themes: 7 }],
      animeTotal: 68,
      backdropUrl: '/media/anime/20/background',
    })

    expect(detail).toMatchObject({
      id: 4214,
      imageUrl: '/media/staff/81',
      backdropUrl: '/media/anime/20/background',
      birthday: 'Jan 21, 1980',
      themes: 95,
      openings: 44,
      endings: 51,
      anime: 68,
      undatedThemes: 0,
    })
    expect(detail.links).toHaveLength(3)
  })

  it('leaves out everything that needs a staff row or an anime', () => {
    const detail = mapArtistDetail({
      artist: {
        id: 8302,
        name: 'Rica Matsumoto',
        malId: null,
        birthday: null,
        about: null,
      },
      stats,
      years: [],
      animeTotal: 0,
    })

    expect(detail).toMatchObject({
      imageUrl: null,
      backdropUrl: null,
      birthday: null,
      info: [],
      links: [],
      years: [],
    })
  })
})
