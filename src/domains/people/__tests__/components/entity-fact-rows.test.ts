import { describe, expect, it } from 'vitest'
import { getCharacterProfile } from '@people/components/character-details/facts'
import { getPersonInfoRows } from '@people/components/person-details/facts'
import { getPersonSubtitle } from '@people/components/person-details/helpers'
import {
  characterProfileFixture,
  personProfileFixture,
} from '@people/showcase/fixtures-profile'

const rowValue = (rows: { label: string; value: string }[], label: string) =>
  rows.filter((row) => row.label === label).map(({ value }) => value)

describe('person information rows', () => {
  const profile = {
    ...personProfileFixture,
    deathDate: '2020-05',
    about: 'Agency: Old agency\nHobbies: cooking',
    facts: {
      agency: ['New agency'],
      occupation: ['Singer', 'Voice actor'],
      education: ['Tokyo school'],
      alias: ['Nana-chan'],
      hobby: ['baking'],
    },
  }
  const rows = getPersonInfoRows(
    profile,
    [
      { label: 'Agency', value: 'Old agency' },
      { label: 'Hobbies', value: 'Cooking' },
    ],
    null
  )

  it('adds the career facts, ours over the biography line', () => {
    expect(rowValue(rows, 'Died')).toEqual(['May 2020'])
    expect(rowValue(rows, 'Occupation')).toEqual(['Singer, Voice actor'])
    expect(rowValue(rows, 'Years active')).toEqual(['Since 1997'])
    expect(rowValue(rows, 'Agency')).toEqual(['New agency'])
    expect(rowValue(rows, 'Education')).toEqual(['Tokyo school'])
    expect(rowValue(rows, 'Also known as')).toEqual(['Nana-chan'])
    expect(rowValue(rows, 'Hobbies').filter(Boolean)).toEqual(['Cooking'])
  })

  it('leaves unknown facts empty', () => {
    const empty = getPersonInfoRows(
      { ...personProfileFixture, activeFrom: null, facts: {} },
      [],
      null
    )
    for (const label of ['Died', 'Occupation', 'Years active', 'Agency']) {
      expect(rowValue(empty, label).filter(Boolean)).toEqual([])
    }
  })

  it('puts the native name under the name', () => {
    expect(getPersonSubtitle(profile, null)).toEqual({
      text: '水樹奈々',
      lang: 'ja',
    })
  })
})

describe('character information rows', () => {
  it('prefers our columns and facts over the biography lines', () => {
    const { facts } = getCharacterProfile({
      ...characterProfileFixture,
      about: 'Eyes: green\nRace: elf\nDebut: chapter 1',
      hairColor: 'Black',
      eyeColor: 'Gray',
      facts: {
        species: ['Human'],
        dislike: ['Mess', 'Titans'],
        first_appearance: ['Chapter 34'],
        alias: ['Captain'],
      },
    })
    expect(rowValue(facts, 'Hair colour')).toEqual(['Black'])
    expect(rowValue(facts, 'Eye colour')).toEqual(['Gray'])
    expect(rowValue(facts, 'Species')).toEqual(['Human'])
    expect(rowValue(facts, 'Dislikes')).toEqual(['Mess, Titans'])
    expect(rowValue(facts, 'First appearance')).toEqual(['Chapter 34'])
    expect(rowValue(facts, 'Also known as')).toEqual(['Captain'])
    expect(rowValue(facts, 'Eyes')).toEqual([])
    expect(rowValue(facts, 'Race')).toEqual([])
    expect(rowValue(facts, 'Debut')).toEqual(['Chapter 1'])
  })
})
