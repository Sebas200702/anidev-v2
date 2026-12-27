/**
 * Tests for the home trending dossier mappers of the people picks.
 *
 * @module domains/search/__tests__/mappers/home-trending-mapper-people
 * @remarks
 * One test per catalog: only what that catalog maps distinctly. The mapper
 * unit keeps the service's DB and cache imports out.
 */
import {
  buildAnimePosterUrl,
  buildPortraitUrl,
} from '@search/mappers/search-preview'
import {
  mapArtistEntry,
  mapCharacterEntry,
  mapStaffEntry,
} from '@search/mappers/home-trending'
import { describe, expect, it } from 'vitest'
import { fieldOf, works } from './home-trending-fixtures'

describe('home trending people mappers', () => {
  it('character: name, voices and the first prose paragraph of `about`', () => {
    const entry = mapCharacterEntry({
      malId: 3,
      name: 'Gojou, Satoru',
      nameKanji: '五条悟',
      about: `__Height:__ 190 cm\n__Grade:__ Special\n\n${'word '.repeat(80)}`,
      favorites: 210_000,
      series: [{ title: 'Jujutsu Kaisen', role: 'Main' }],
      voices: [
        { name: 'Nakamura, Yuuichi', language: 'Japanese' },
        { name: 'Ray Chase', language: 'English' },
      ],
      appearances: 4,
    })

    expect(entry).toMatchObject({ title: 'Satoru Gojou', nativeName: '五条悟' })
    expect(entry.href).toBe('/character/3/satoru-gojou')
    expect(fieldOf(entry)['Voice (JP)']).toBe('Yuuichi Nakamura')
    expect(entry.synopsis?.startsWith('word')).toBe(true)
    expect(entry.synopsis?.endsWith('word…')).toBe(true)
    expect(entry.synopsis?.length).toBeLessThanOrEqual(260)
  })

  it('artist: anime posters as works, no portrait without one', () => {
    const entry = mapArtistEntry({
      id: 5,
      name: 'LiSA',
      staffId: 9,
      hasPortrait: false,
      staff: null,
      songs: 24,
      animes: 15,
      topSongs: [{ title: 'Gurenge', animeId: 38000, anime: 'Demon Slayer' }],
    })

    expect(entry.workUrls).toEqual([buildAnimePosterUrl(38000, 'small')])
    expect(entry.imageUrl).toBeUndefined()
    expect(entry.href).toBe('/artist/5/lisa')
    expect(fieldOf(entry)['Top song']).toBe('Gurenge')
  })

  it('artist: portrait only when the staff row is the same person', () => {
    const entryOf = (name: string) =>
      mapArtistEntry({
        id: 5,
        name: 'LiSA',
        staffId: 9,
        hasPortrait: true,
        staff: { name, givenName: null, familyName: null, aliases: [] },
        songs: 1,
        animes: 1,
        topSongs: [],
      })

    expect(entryOf('LiSA').imageUrl).toBe(buildPortraitUrl('staff', 9, 'large'))
    expect(entryOf('Someone Else').imageUrl).toBeUndefined()
  })

  it('staff: flipped name, portrait and best-known work', () => {
    const entry = mapStaffEntry({
      malId: 1870,
      name: 'Miyazaki, Hayao',
      roles: 'Director',
      credits: 4,
      works,
    })

    expect(entry.title).toBe('Hayao Miyazaki')
    expect(entry.href).toBe('/staff/1870/hayao-miyazaki')
    expect(entry.imageUrl).toBe(buildPortraitUrl('staff', 1870, 'large'))
    expect(fieldOf(entry)['Best known']).toBe('A')
  })

  it('artist: the artist own image comes before the staff portrait', () => {
    const entry = mapArtistEntry({
      id: 5,
      name: 'LiSA',
      staffId: null,
      hasPortrait: false,
      staff: null,
      songs: 24,
      animes: 15,
      topSongs: [],
      media: [
        {
          id: 3,
          mediaType: 'poster',
          src: 'https://upload.wikimedia.org/a.jpg',
          size: 'large',
        },
      ],
    })

    expect(entry.imageUrl).toContain('/artist/5')
  })
})
