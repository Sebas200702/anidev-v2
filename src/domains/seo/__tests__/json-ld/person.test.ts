import { describe, expect, it } from 'vitest'
import { buildPersonJsonLd } from '@seo/utils/json-ld'

describe('buildPersonJsonLd', () => {
  it('builds a Person with absolute url and image', () => {
    expect(
      buildPersonJsonLd({
        baseUrl: 'https://anidev.app',
        url: '/character/422/guts',
        name: 'Guts',
        alternateNames: ['Gattsu', 'Guts'],
        description: 'The Black Swordsman.',
        imagePath: '/media/character/422/portrait.webp',
        birthDate: '1980-02-02',
        gender: 'Male',
        sameAs: ['https://twitter.com/x'],
      })
    ).toEqual({
      '@type': 'Person',
      name: 'Guts',
      alternateName: ['Gattsu'],
      description: 'The Black Swordsman.',
      image: 'https://anidev.app/media/character/422/portrait.webp',
      url: 'https://anidev.app/character/422/guts',
      birthDate: '1980-02-02',
      gender: 'Male',
      sameAs: ['https://twitter.com/x'],
    })
  })

  it('omits empty fields and a non ISO birth date', () => {
    const node = buildPersonJsonLd({
      baseUrl: 'https://anidev.app',
      url: '/staff/1/x',
      name: 'X',
      birthDate: 'Jan 21, 1980',
      imagePath: null,
    })
    expect(Object.keys(node).sort()).toEqual(['@type', 'name', 'url'])
  })
})
