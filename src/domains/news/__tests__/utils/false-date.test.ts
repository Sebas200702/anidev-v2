import { describe, expect, it } from 'vitest'
import { isFiller } from '@news/utils/filler'
import { givesOtherDate } from '@news/utils/other-season'

const page = [
  'The anime premieres in April 2027 on Moon TV.',
  'The manga was published in 2019 by Sun Press.',
  'Ken Abe was born in 1946.',
]

describe('givesOtherDate', () => {
  it.each([
    'The anime premieres in April 2025.',
    'The anime premieres in Fall 2027.',
    'Ken Abe was born in 1950.',
  ])('is true of %s', (text) => {
    expect(givesOtherDate(text, page)).toBe(true)
  })
  it.each([
    'The anime debuts in April 2027.',
    'Sun Press released the manga in 2019.',
    'The studio was founded in 2001.',
    'Ken Abe started in 2019, publishing comics.',
  ])('is false of %s', (text) => {
    expect(givesOtherDate(text, page)).toBe(false)
  })
})

describe('isFiller', () => {
  const titles = ['Paper Lantern']

  it.each([
    'Fans can look forward to Paper Lantern.',
    'More details will follow.',
  ])('cuts %s', (text) => {
    expect(isFiller(text, titles)).toBe(true)
  })
  it.each([
    'Fans can look forward to it in April 2027.',
    'More details come from Ann Lee.',
    'The visual shows the cast.',
  ])('keeps %s', (text) => {
    expect(isFiller(text, titles)).toBe(false)
  })
})
