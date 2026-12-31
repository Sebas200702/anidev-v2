/** Dates a fix may add, and time words that go without one. */
import { describe, expect, it } from 'vitest'
import { addsDate } from '@news/utils/added-dates'
import { withoutTime } from '@news/utils/source-claims/timeless'

const PARAGRAPH =
  'The first season premiered on October 3, 2026, and streams worldwide.'
const OTHER = 'The special event is on July 11, 2027.'
const FROM =
  'The first season premiered on October 3, 2026, and is currently streaming.'

describe('a date the editor adds', () => {
  it.each([
    'The first season premiered on October 3, 2026, and streams as of July 11, 2027.',
    'The first season premiered on October 3, 2026, and streams since Monday.',
    'The first season premiered in Fall 2026.',
    'The first season premiered on October 3, 2026, and streams until 2028.',
    'The first season premiered on October 3, 2026, and ends in July.',
  ])('is not in its paragraph: %s', (to) => {
    expect(addsDate(FROM, to, [PARAGRAPH, OTHER])).toBe(true)
  })

  it('stands in its paragraph, or in the sentence', () => {
    const from = 'The first season premiered this year.'
    const to = 'The first season premiered in October 2026.'
    expect(addsDate(from, to, [PARAGRAPH, OTHER])).toBe(false)
    expect(addsDate(FROM, FROM, [OTHER])).toBe(false)
  })

  it('takes no verb for a month', () => {
    const to = 'The first season may march on.'
    expect(addsDate(FROM, to, [PARAGRAPH])).toBe(false)
  })
})

describe('a time phrase goes and the fact stays', () => {
  it.each([
    [FROM, 'The first season premiered on October 3, 2026, and is streaming.'],
    [
      'The studio recently revealed a new visual.',
      'The studio revealed a new visual.',
    ],
    [
      'Currently, the series streams on two services.',
      'The series streams on two services.',
    ],
    [
      'The publisher confirmed the date earlier this week.',
      'The publisher confirmed the date.',
    ],
    ['As of today, the cast has six members.', 'The cast has six members.'],
  ])('%s', (from, to) => {
    expect(withoutTime(from)).toBe(to)
  })

  it.each([
    'The second season is coming soon.',
    'This season follows a knight.',
    'The film opens next year.',
  ])('but nothing broken is left of "%s"', (text) => {
    expect(withoutTime(text)).toBeNull()
  })
})
