import { describe, expect, it } from 'vitest'
import { isWrongTime } from '@news/utils/source-claims/relative-time'

const today = new Date('2026-12-28T12:00:00Z')
const dated = (value: string) => ({
  claims: [
    {
      kind: 'date' as const,
      date: { role: 'premiere' as const, value, subject: 'Foo' },
      novelty: 'new' as const,
      outlets: [],
    },
  ],
})

describe('isWrongTime', () => {
  it.each([
    "The announcement highlights the series' launch later this year.",
    'The anime starts next month.',
    'The studio recently revealed a visual.',
    'It premieres soon.',
    'It is now airing.',
    'VIZ is planning a Spring 2025 release.',
  ])('holds %s', (text) => {
    expect(isWrongTime(text, dated('2027-fall'), today)).toBe(true)
  })

  it.each([
    ['It premieres next year.', '2027-fall'],
    ['It opens next month.', '2027-01-09'],
    ['The upcoming anime has a visual.', '2027'],
    ['It premieres in Fall 2027.', '2027-fall'],
  ])('lets %s through with the date %s', (text, value) => {
    expect(isWrongTime(text, dated(value), today)).toBe(false)
  })

  it('needs a date for "upcoming"', () => {
    expect(isWrongTime('The upcoming anime.', { claims: [] }, today)).toBe(true)
  })
})
