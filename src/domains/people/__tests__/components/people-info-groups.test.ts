import { describe, expect, it } from 'vitest'
import { buildCharacterInfoGroups } from '@people/components/character-details/info-groups'
import { buildPersonInfoGroups } from '@people/components/person-details/info-groups'
import {
  characterProfileFixture,
  personProfileFixture,
} from '@people/showcase/fixtures-profile'

const character = {
  ...characterProfileFixture,
  about: null,
  facts: {
    occupation: ['Soldier', 'Thug'],
    creator: ['Hajime Isayama'],
    first_appearance: ['Attack on Titan'],
  },
  links: [{ label: 'AniList', href: 'https://anilist.co/character/1' }],
}
const sections = {
  role: 'Main' as const,
  counts: { anime: 21, manga: 7 },
  appearances: [
    {
      medium: 'manga' as const,
      malId: 23390,
      title: 'Attack on Titan',
      role: 'Main' as const,
      imageUrl: '/c.jpg',
    },
  ],
}

describe('buildCharacterInfoGroups', () => {
  it('draws the origin as cards and the lists as words', () => {
    const groups = buildCharacterInfoGroups(character, sections)
    const out = JSON.stringify(groups)
    expect(groups[0]?.title).toBe('Origin')
    expect(out).toContain('/manga/23390/attack-on-titan')
    expect(out).toContain('Hajime Isayama')
    expect(out).toContain('{"name":"Soldier"}')
    expect(out).toContain('https://anilist.co/character/1')
    for (const dropped of ['"Role"', '"Favorites"', '"Anime"', '"Manga"']) {
      expect(out).not.toContain(`"label":${dropped}`)
    }
  })
})

describe('buildPersonInfoGroups', () => {
  const profile = {
    ...personProfileFixture,
    favorites: 20295,
    notableWorks: {
      cards: [1, 2, 3, 4].map((malId) => ({
        medium: 'anime' as const,
        malId,
        title: `Work ${malId}`,
        imageUrl: '/w.jpg',
        year: 2020,
        score: null,
        positions: ['Story', 'Art'],
        type: 'TV',
      })),
      others: [],
    },
  }

  it('shows the audience and three known works', () => {
    const groups = buildPersonInfoGroups(profile, null)
    expect(groups.slice(0, 2).map(({ title }) => title)).toEqual([
      'Audience',
      'Known for',
    ])
    const out = JSON.stringify(groups)
    expect(out).toContain('20,295')
    expect(out).toContain('Story, Art')
    expect(out).toContain('/anime/3/work-3')
    expect(out).not.toContain('Work 4')
    expect(out).not.toContain('"label":"Credits"')
  })
})

describe('songs of a staff member', () => {
  const songs = (music: number) => {
    const groups = buildPersonInfoGroups(
      {
        ...personProfileFixture,
        counts: { ...personProfileFixture.counts, music },
      },
      null
    )
    return JSON.stringify(groups)
  }

  it('are a detail of the card', () => {
    expect(songs(12)).toContain('{"label":"Songs","value":"12"}')
    expect(songs(1200)).toContain('"value":"1,200"')
  })

  it('are left out without any', () => {
    expect(songs(0)).not.toContain('"label":"Songs"')
  })
})
