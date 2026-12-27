import { describe, expect, it } from 'vitest'
import { isSamePerson, toStaffPortraitId } from '@music/utils/same-person'

const staff = (name: string, aliases: string[] = []) => ({
  name,
  givenName: null,
  familyName: null,
  aliases,
})

describe('isSamePerson', () => {
  it.each([
    ['Nana Mizuki', staff('Mizuki, Nana')],
    ['Kouji Wada', staff('Wada, Koji')],
    ['HAL-CA', staff('halca')],
    ['Mimi Meme Mimi', staff('MimimemeMIMI')],
    ['Ayaka Oohashi', staff('Ohashi, Ayaka')],
    ["Shun'ya Oohira", staff('Ohira, Shunya')],
    ['Yuzu (ゆず)', staff('Yuzu')],
    ['TRUE', staff('Karasawa, Miho', ['TRUE'])],
    ['Yumiko Shiina', staff('Sheena, Ringo', ['Ringo Shiina, Yumiko Shiina'])],
  ])('matches %s', (artist, person) => {
    expect(isSamePerson(artist, person)).toBe(true)
  })

  it.each([
    ['Sara (CV: Ayane Sakura)', staff('Sara')],
    ['Marie (Kana Hanazawa)', staff('Marie')],
    ['Nujabes feat. Shing02', staff('Nujabes')],
    ['Sutopuri', staff('Strawberry Prince', ['StPri'])],
    ['Anyone', staff('Someone, Else', [''])],
  ])('rejects %s', (artist, person) => {
    expect(isSamePerson(artist, person)).toBe(false)
  })

  it('matches the given and family name columns', () => {
    expect(
      isSamePerson('Nana Mizuki', {
        name: 'x',
        givenName: 'Nana',
        familyName: 'Mizuki',
        aliases: [],
      })
    ).toBe(true)
  })
})

describe('toStaffPortraitId', () => {
  it('gives the staff id only for the same person', () => {
    const person = staff('Mizuki, Nana')
    expect(toStaffPortraitId('Nana Mizuki', 81, person)).toBe(81)
    expect(toStaffPortraitId('Sara (CV: X)', 81, person)).toBeNull()
    expect(toStaffPortraitId('Nana Mizuki', 81, null)).toBeNull()
    expect(toStaffPortraitId('Nana Mizuki', null, person)).toBeNull()
  })
})
