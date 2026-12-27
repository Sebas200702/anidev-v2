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

const staffRow = {
  kind: null,
  country: null,
  formedDate: null,
  formedPrecision: null,
  staffName: 'Mizuki, Nana' as string | null,
  staffGivenName: null,
  staffFamilyName: null,
  staffAliases: null,
  staffBirthday: null,
  nameNative: null,
  deathDate: null,
  activeFrom: null,
  activeTo: null,
  staffNameNative: null,
  staffDeathDate: null,
  staffActiveFrom: null,
  staffActiveTo: null,
}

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
        ...staffRow,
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

  it('never gives a group a birth date or a body', () => {
    const detail = mapArtistDetail({
      artist: {
        ...staffRow,
        id: 9,
        name: 'Sphere',
        malId: 81,
        staffName: 'Sphere',
        kind: 'group',
        formedDate: '2009-04-01',
        formedPrecision: 'month',
        birthday: '2009-02-15',
        deathDate: '2020-01-01',
        about: 'Blood type: O\nHeight: 150 cm\nHometown: Tokyo',
        staffBirthday: '2009-02-15',
      },
      stats,
      years: [],
      animeTotal: 0,
    })
    expect(detail).toMatchObject({
      birthday: null,
      deathDate: null,
      formed: 'Apr 2009',
      info: [{ label: 'Hometown', value: 'Tokyo' }],
    })
  })

  it('leaves out everything that needs a staff row or an anime', () => {
    const detail = mapArtistDetail({
      artist: {
        id: 8302,
        name: 'Rica Matsumoto',
        malId: null,
        birthday: null,
        about: null,
        ...staffRow,
        staffName: null,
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

  const linked = {
    id: 1,
    name: 'Nana Mizuki',
    malId: 81,
    birthday: null,
    about: 'Hometown: Niihama\n\nA singer.',
    ...staffRow,
    staffBirthday: '1980-01-21',
  }
  const map = (artist: Partial<typeof linked>) =>
    mapArtistDetail({
      artist: { ...linked, ...artist },
      stats,
      years: [],
      animeTotal: 0,
    })

  it('shows the staff biography, birthday and page of a matching person', () => {
    expect(map({})).toMatchObject({
      malId: 81,
      birthday: 'Jan 21, 1980',
      about: 'A singer.',
      person: { malId: 81, name: 'Mizuki, Nana' },
    })
  })

  it('shows nothing of a staff row with another name', () => {
    expect(map({ name: 'Nana Mizuki feat. Someone' })).toMatchObject({
      malId: null,
      imageUrl: null,
      birthday: null,
      about: null,
      bio: null,
      person: null,
      info: [],
    })
  })

  it('prints the own fields, as precise as known, and web links only', () => {
    const detail = mapArtistDetail({
      artist: {
        ...linked,
        kind: 'group',
        country: 'JP',
        birthday: '--03-05',
        formedDate: '2004-06-01',
        formedPrecision: 'month',
      },
      stats,
      years: [],
      animeTotal: 0,
      links: [
        { site: 'Site', url: 'https://example.com/' },
        { site: 'Bad', url: 'javascript:alert(1)' },
      ],
    })
    expect(detail).toMatchObject({
      kind: 'group',
      country: 'Japan',
      birthday: null,
      formed: 'Jun 2004',
      websites: [{ label: 'Site', href: 'https://example.com/' }],
    })
    expect(map({ formedDate: '2004-01-01' } as object).formed).toBe('2004')
  })

  it('prefers the artist own image to the linked staff portrait', () => {
    const map = (media: { id: number; duplicateOf: number | null }[]) =>
      mapArtistDetail({
        artist: {
          id: 4214,
          name: 'Nana Mizuki',
          malId: 81,
          birthday: null,
          about: null,
          ...staffRow,
          media: media.map((row) => ({
            ...row,
            mediaType: 'poster',
            src: `https://upload.wikimedia.org/${row.id}.jpg`,
            size: 'large',
          })),
        },
        stats,
        years: [],
        animeTotal: 0,
      }).imageUrl

    expect(map([{ id: 3, duplicateOf: null }])).toBe('/media/artist/4214')
    expect(map([{ id: 3, duplicateOf: 2 }])).toBe('/media/staff/81')
    expect(map([])).toBe('/media/staff/81')
  })
})
