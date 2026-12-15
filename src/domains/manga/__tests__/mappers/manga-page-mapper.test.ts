import { describe, expect, it } from 'vitest'
import { mapMangaCharacters, mapMangaStaff } from '@manga/mappers/manga-page'
import type { MangaFullDetails } from '@manga/types'

const character = (
  characterId: number,
  role: string,
  voiceActors: MangaFullDetails['characters'][number]['voiceActors'] = []
) => ({
  characterId,
  name: `C${characterId}`,
  role,
  imageUrl: '/c',
  voiceActors,
})

describe('mapMangaCharacters', () => {
  it('lists main characters first, keeping names in order within a role', () => {
    const mapped = mapMangaCharacters([
      character(1, 'Background'),
      character(2, 'Supporting'),
      character(3, 'Main'),
      character(4, 'Main'),
    ])
    expect(mapped.map(({ malId }) => malId)).toEqual([3, 4, 2, 1])
  })

  it('reshapes voice actors like the anime cast', () => {
    const [mapped] = mapMangaCharacters([
      character(1, 'Main', [
        { staffId: 9, name: 'Actor', language: 'Japanese', imageUrl: '/a' },
      ]),
    ])
    expect(mapped.voiceActors).toEqual([
      {
        language: 'Japanese',
        person: {
          malId: 9,
          url: '/staff/9/actor',
          name: 'Actor',
          imageUrl: '/a',
        },
      },
    ])
  })
})

describe('mapMangaCharacters urls', () => {
  it('links characters to their canonical slug page', () => {
    const [mapped] = mapMangaCharacters([character(1, 'Main')])
    expect(mapped.url).toBe('/character/1/c1')
  })
})

describe('mapMangaStaff', () => {
  it('groups one row per person with each position once', () => {
    const staff = mapMangaStaff([
      { staffId: 1, name: 'Miura', role: 'Story', imageUrl: '/1' },
      { staffId: 2, name: 'Gaga', role: 'Art', imageUrl: '/2' },
      { staffId: 1, name: 'Miura', role: 'Art', imageUrl: '/1' },
      { staffId: 1, name: 'Miura', role: 'Art', imageUrl: '/1' },
    ])
    expect(
      staff.map(({ person, positions }) => [person.malId, positions])
    ).toEqual([
      [1, ['Story', 'Art']],
      [2, ['Art']],
    ])
  })

  it('links each person to their canonical slug page', () => {
    const [entry] = mapMangaStaff([
      { staffId: 1, name: 'Miura, Kentarou', role: 'Story', imageUrl: '/1' },
    ])
    expect(entry.person.url).toBe('/staff/1/kentarou-miura')
  })
})
