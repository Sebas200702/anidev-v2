import { describe, expect, it } from 'vitest'
import {
  getPersonKicker,
  getPersonStat,
  getPersonSubtitle,
  getPersonTabs,
  isVoiceActor,
} from '@people/components/person-details/helpers'
import {
  formatBirthday,
  getDecadeBars,
  getPersonInfoRows,
} from '@people/components/person-details/facts'
import type { PersonProfile, PersonStats } from '@people/types'

const person = (counts: Partial<PersonProfile['counts']>): PersonProfile => ({
  malId: 65,
  name: 'Miyano, Mamoru',
  imageUrl: 'x',
  favorites: null,
  givenName: null,
  familyName: null,
  birthday: '1983-06-08',
  gender: null,
  about: null,
  counts: { voices: 0, animeCredits: 0, mangaCredits: 0, music: 0, ...counts },
})
const stats: PersonStats = {
  voicedAnime: 585,
  animeByDecade: [{ decade: 2010, count: 299 }],
  positions: [{ name: 'Director', count: 11 }],
  languages: [{ language: 'Japanese', count: 199 }],
  alternativeNames: ['マモ, マモちゃん'],
}

describe('person page helpers', () => {
  it('reads a person as a voice actor when roles dominate the credits', () => {
    expect(
      isVoiceActor({ voices: 199, animeCredits: 9, mangaCredits: 0, music: 0 })
    ).toBe(true)
    expect(
      isVoiceActor({ voices: 0, animeCredits: 9, mangaCredits: 0, music: 0 })
    ).toBe(false)
    expect(
      isVoiceActor({ voices: 3, animeCredits: 9, mangaCredits: 0, music: 0 })
    ).toBe(false)
  })

  it('names the kind and the top language or position', () => {
    expect(getPersonKicker(person({ voices: 199 }), stats)).toBe(
      'Voice actor · Japanese'
    )
    expect(getPersonKicker(person({ animeCredits: 23 }), stats)).toBe(
      'Staff · Director'
    )
    expect(getPersonKicker(person({ animeCredits: 1 }), null)).toBe('Staff')
  })

  it('shows roles for voice actors and credits for staff', () => {
    expect(getPersonStat(person({ voices: 199 }), stats)).toEqual({
      label: 'Roles',
      value: '199',
      note: '585 anime',
    })
    expect(
      getPersonStat(person({ animeCredits: 23, mangaCredits: 2 }), null)
    ).toEqual({
      label: 'Credits',
      value: '25',
      note: '23 anime · 2 manga',
    })
    expect(getPersonStat(person({}), null)).toBeUndefined()
  })

  it('offers only the tabs with data', () => {
    expect(getPersonTabs(person({})).map(({ id }) => id)).toEqual(['overview'])
    expect(
      getPersonTabs(person({ voices: 2, animeCredits: 3 })).map(({ id }) => id)
    ).toEqual(['overview', 'credits', 'roles'])
  })

  it('formats birthdays and falls back to nothing', () => {
    expect(formatBirthday('1983-06-08')).toBe('June 8, 1983')
    expect(formatBirthday('1983')).toBe('1983')
    expect(formatBirthday('June?')).toBe('')
    expect(formatBirthday(null)).toBe('')
  })

  it('uses Japanese aliases as subtitle, else the birth date', () => {
    expect(getPersonSubtitle(person({}), stats)).toEqual({
      text: 'マモ · マモちゃん',
      lang: 'ja',
    })
    expect(getPersonSubtitle(person({}), null)).toEqual({
      text: 'Born June 8, 1983',
    })
  })

  it('orders the facts and skips unknown rows', () => {
    const rows = getPersonInfoRows(
      person({ voices: 199 }),
      [
        { label: 'Skills', value: 'Harp' },
        { label: 'Birthplace', value: 'Saitama' },
      ],
      null
    )
    expect(
      rows.filter(({ value }) => value !== '').map(({ label }) => label)
    ).toEqual(['Born', 'Birthplace', 'Skills', 'Roles'])
  })

  it('labels the decade columns', () => {
    expect(getDecadeBars(stats)).toEqual([{ label: '2010s', value: 299 }])
    expect(getDecadeBars(null)).toEqual([])
  })
})
