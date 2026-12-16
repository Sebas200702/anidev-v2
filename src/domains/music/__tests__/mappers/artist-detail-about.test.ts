/**
 * Tests for the artist biography parser and birth date format.
 *
 * @module domains/music/__tests__/mappers/artist-detail-about
 */
import { describe, expect, it } from 'vitest'
import {
  extractArtistBio,
  formatBirthday,
  parseArtistAbout,
} from '@music/mappers/artist-detail'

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

describe('parseArtistAbout', () => {
  it('reads the facts in display order and the social links', () => {
    const { info, links } = parseArtistAbout(ABOUT)

    expect(info.map(({ label }) => label)).toEqual([
      'Birth name',
      'Hometown',
      'Blood type',
      'Height',
      'Hobbies',
    ])
    expect(info[1]).toEqual({
      label: 'Hometown',
      value: 'Niihama, Ehime, Japan',
    })
    expect(links).toEqual([
      {
        label: 'X',
        handle: '@NM_NANAPARTY',
        href: 'https://x.com/NM_NANAPARTY',
      },
      {
        label: 'Instagram',
        handle: '@nanamizuki_nm7',
        href: 'https://www.instagram.com/nanamizuki_nm7',
      },
      {
        label: 'YouTube',
        handle: '@mizuki_nana',
        href: 'https://www.youtube.com/@mizuki_nana',
      },
    ])
  })

  it('accepts the aliases MAL uses and skips what is not a handle', () => {
    const { info, links } = parseArtistAbout(
      'Birthplace: Tokyo, Japan\nTwitter: @someone\nIG: not a handle\nHobby:'
    )

    expect(info).toEqual([{ label: 'Hometown', value: 'Tokyo, Japan' }])
    expect(links).toEqual([
      { label: 'X', handle: '@someone', href: 'https://x.com/someone' },
    ])
  })

  it('returns nothing without a biography', () => {
    expect(parseArtistAbout(null)).toEqual({ info: [], links: [] })
    expect(parseArtistAbout('Just prose, no facts.')).toEqual({
      info: [],
      links: [],
    })
  })
})

describe('formatBirthday', () => {
  it('formats a full date and drops partial ones', () => {
    expect(formatBirthday('1980-01-21')).toBe('Jan 21, 1980')
    expect(formatBirthday('1980-01-00')).toBeUndefined()
    expect(formatBirthday('1980')).toBeUndefined()
    expect(formatBirthday(null)).toBeUndefined()
  })
})

describe('extractArtistBio', () => {
  it('keeps the free text and drops the fact and social lines', () => {
    expect(extractArtistBio(ABOUT)).toBe(
      'Her singing style comes from singing Enka: since she was young.'
    )
  })

  it('joins several paragraphs with a space', () => {
    expect(
      extractArtistBio('Twitter: @x\n\nA duo.\n\nThey met at night.')
    ).toBe('A duo. They met at night.')
  })

  it.each([null, '', 'X: @only_links'])(
    'is null without free text (%s)',
    (about) => {
      expect(extractArtistBio(about)).toBeNull()
    }
  )
})
