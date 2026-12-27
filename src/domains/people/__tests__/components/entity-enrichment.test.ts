import { describe, expect, it } from 'vitest'
import { getCharacterProfile } from '@people/components/character-details/facts'
import { getPersonInfoRows } from '@people/components/person-details/facts'
import {
  characterProfileFixture,
  personProfileFixture,
} from '@people/showcase/fixtures-profile'

const value = (rows: { label: string; value: string }[], label: string) =>
  rows.filter((row) => row.label === label).map((row) => row.value)

describe('character facts', () => {
  it('prefers a full date, then a day, then a year', () => {
    const base = { ...characterProfileFixture, about: 'Birthday: June 1' }
    const read = (birthday: string | null, dateOfBirth: string | null) =>
      value(
        getCharacterProfile({ ...base, birthday, dateOfBirth }).facts,
        'Birthday'
      )
    expect(read('--12-25', '1990-01-02')).toEqual(['January 2, 1990'])
    expect(read('1998', null)).toEqual(['June 1'])
    expect(read(null, '1990-01-02')).toEqual(['January 2, 1990'])
    expect(read(null, null)).toEqual(['June 1'])
  })

  it.each([
    ['1998', null, 'December 25', 'December 25'],
    ['1998-12', null, 'December 25', 'December 25'],
    ['1998', null, null, '1998'],
    ['1998', null, '1998', '1998'],
    ['1998', null, 'Unknown', '1998'],
    ['1998', '1998-12-25', 'June 1', 'December 25, 1998'],
    ['--12-25', null, 'December 25, 1998', 'December 25, 1998'],
    ['--12-25', null, 'June 1', 'December 25'],
    ['--12-25', '1998-12-25', null, 'December 25, 1998'],
  ])(
    'keeps the most informative birthday: %s, %s, %s',
    (birthday, dateOfBirth, line, printed) => {
      const { facts } = getCharacterProfile({
        ...characterProfileFixture,
        birthday,
        dateOfBirth,
        about: line ? `Birthday: ${line}` : null,
      })
      expect(value(facts, 'Birthday')).toEqual([printed])
    }
  )

  it('cleans ages and drops unknown values from columns and biography', () => {
    const { facts } = getCharacterProfile({
      ...characterProfileFixture,
      age: '17-',
      bloodType: 'Unknown',
      gender: null,
      about: 'Blood type: Unknown\nEyes: ?\nHair: Black',
      hairColor: null,
      eyeColor: null,
      facts: {},
    })
    expect(value(facts, 'Age')).toEqual(['17+'])
    expect(value(facts, 'Blood type')).toEqual([])
    expect(value(facts, 'Eyes')).toEqual([])
    expect(value(facts, 'Hair')).toEqual(['Black'])
  })
})

describe('person information rows', () => {
  const facts = [
    { label: 'Birth place', value: 'Old town' },
    { label: 'Height', value: '1m' },
    { label: 'Hobbies', value: 'Go' },
  ]

  it('shows the new columns once, over the biography lines', () => {
    const rows = getPersonInfoRows(
      {
        ...personProfileFixture,
        birthplace: 'Saitama',
        bloodType: 'A',
        height: 170,
      },
      facts,
      null
    )
    expect(value(rows, 'Birthplace')).toEqual(['Saitama'])
    expect(value(rows, 'Birth place')).toEqual([])
    expect(value(rows, 'Blood type')).toEqual(['A'])
    expect(value(rows, 'Height')).toEqual(['170 cm'])
  })

  it('keeps the biography lines when the columns are empty', () => {
    const rows = getPersonInfoRows(
      {
        ...personProfileFixture,
        birthplace: null,
        bloodType: null,
        height: null,
      },
      facts,
      null
    )
    expect(value(rows, 'Birth place')).toEqual(['Old town'])
    expect(value(rows, 'Height')).toEqual(['1m'])
    expect(value(rows, 'Blood type')).toEqual([])
  })
})
