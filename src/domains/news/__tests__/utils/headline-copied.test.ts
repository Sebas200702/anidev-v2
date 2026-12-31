/** A headline of ours against those of the outlets. */
import { describe, expect, it } from 'vitest'
import { copiedHeadline, plainHeadline } from '@news/utils/headline-copied'

const NAMES = ['Lantern Saint']
const PAGES = [
  'Lantern Saint TV Anime Streams Main Promotional Video',
  'The official site of the anime streamed its main promotional video on Friday, and the video tells the date of the premiere.',
]

describe('copiedHeadline', () => {
  it.each([
    'Lantern Saint TV Anime Streams Main Promotional Video',
    'Lantern Saint TV anime streams main promotional video.',
    'Lantern Saint TV Anime Streams Main Promotional Video Online',
  ])('finds "%s"', (title) => {
    expect(copiedHeadline(title, PAGES, NAMES)).toBe(PAGES[0])
  })

  it.each([
    'A new trailer gives the premiere date of Lantern Saint',
    'Main promotional video of Lantern Saint is out',
    'Lantern Saint',
  ])('leaves "%s"', (title) => {
    expect(copiedHeadline(title, PAGES, NAMES)).toBeNull()
  })

  it('compares with headlines alone, not with sentences', () => {
    const page = ['Lantern Saint gets a second season in April 2027.']
    const title = 'Lantern Saint gets a second season in April 2027'
    expect(copiedHeadline(title, page, NAMES)).toBeNull()
  })
})

describe('plainHeadline', () => {
  it.each([
    ['Lantern Saint gets a season in July 2027.', []],
    ['Lantern Saint gets a season in July 2027. ', []],
  ])('has no full stop: %s', (title, names) => {
    expect(plainHeadline(title, names)).toBe(
      'Lantern Saint gets a season in July 2027'
    )
  })

  it.each([
    ['What comes next?', []],
    ['The wait goes on...', []],
    ['A trailer for Lily C.A.T.', []],
    ['A trailer for Oh Dr.', ['Oh Dr.']],
  ])('keeps "%s"', (title, names) => {
    expect(plainHeadline(title, names)).toBe(title)
  })
})
