import { describe, expect, it } from 'vitest'
import {
  getCharacterInfoRows,
  getCharacterKicker,
  getCharacterStat,
  getCharacterTabs,
} from '@people/components/character-details/helpers'
import { getCharacterProfile } from '@people/components/character-details/facts'
import { getVoiceLanguages } from '@people/components/voice-actors/helpers'
import type { CharacterProfile } from '@people/types'

const actor = (staffId: number) => ({ staffId, name: 'A, B', imageUrl: 'x' })
const profile: CharacterProfile = {
  malId: 422,
  name: 'Guts',
  nameKanji: 'ガッツ',
  imageUrl: 'x',
  favorites: 23693,
  about: 'Eyes: brown\nHair: black,',
  gender: 'Male',
  dateOfBirth: null,
  birthday: null,
  bloodType: null,
  height: null,
  weight: null,
  age: null,
  hairColor: null,
  eyeColor: null,
  facts: {},
  links: [],
  voiceActors: [
    { language: 'English', actors: [actor(1), actor(2)] },
    { language: 'Japanese', actors: [actor(3)] },
  ],
}

describe('character page helpers', () => {
  it('lists only the tabs with data, as real links with counts', () => {
    expect(getCharacterTabs(profile, { total: 10, media: [] })).toEqual([
      {
        id: 'overview',
        label: 'Overview',
        href: '/character/422/guts',
        count: undefined,
      },
      {
        id: 'appearances',
        label: 'Appearances',
        href: '/character/422/guts/appearances',
        count: 10,
      },
      {
        id: 'voices',
        label: 'Voice actors',
        href: '/character/422/guts/voices',
        count: 3,
      },
    ])
    const bare = { ...profile, voiceActors: [] }
    expect(
      getCharacterTabs(bare, { total: 0, media: [] }).map(({ id }) => id)
    ).toEqual(['overview'])
  })

  it('shows favorites with the works count, and nothing when unknown', () => {
    expect(getCharacterStat(profile, { anime: 10, manga: 1 })).toEqual({
      label: 'Favorites',
      value: '23,693',
      note: '10 anime · 1 manga',
    })
    expect(
      getCharacterStat({ ...profile, favorites: null }, null)
    ).toBeUndefined()
    expect(
      getCharacterStat(profile, { anime: 0, manga: 0 })?.note
    ).toBeUndefined()
  })

  it('merges column facts with the about lines without repeating', () => {
    const { facts, prose } = getCharacterProfile({
      ...profile,
      about: 'Gender: male\nEyes: brown\nHe wields a sword.',
      height: 190,
    })
    expect(facts).toEqual([
      { label: 'Gender', value: 'Male' },
      { label: 'Height', value: '190 cm' },
      { label: 'Eyes', value: 'Brown' },
    ])
    expect(prose).toBe('He wields a sword.')
  })

  it('builds the kicker and info rows, leaving out unknowns', () => {
    expect(getCharacterKicker('Main')).toBe('Character · Main role')
    expect(getCharacterKicker(undefined)).toBe('Character')
    const rows = getCharacterInfoRows(profile, [], 'Main', {
      anime: 9,
      manga: 0,
    })
    expect(rows.filter(({ value }) => value !== '')).toEqual([
      { label: 'Role', value: 'Main' },
      { label: 'Favorites', value: '23,693' },
      { label: 'Anime', value: '9' },
    ])
  })

  it('puts Japanese first in the dub languages', () => {
    expect(getVoiceLanguages(profile.voiceActors)).toEqual([
      { id: 'japanese', label: 'Japanese', count: 1 },
      { id: 'english', label: 'English', count: 2 },
    ])
  })
})
