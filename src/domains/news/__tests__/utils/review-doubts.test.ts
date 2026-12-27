import { describe, expect, it } from 'vitest'
import {
  evidenceFor,
  placeDoubts,
  shortReason,
} from '@news/utils/review-doubts'

const fields = [
  { key: 'title', text: 'Frieren returns' },
  { key: 'standfirst', text: 'A summary with Madhouse.' },
  { key: '0', text: 'It premieres on October 1, 2026. Madhouse returns.' },
]
const date = {
  code: 'reading' as const,
  kind: 'date',
  quote: 'October 1, 2026',
}

describe('placeDoubts', () => {
  it('puts a doubt at the first block holding its words, any case', () => {
    const studio = { code: 'headline' as const, quote: 'madhouse' }
    const placed = placeDoubts([date, studio], fields)

    expect(placed.byField.get('0')).toEqual([date])
    expect(placed.byField.get('standfirst')).toEqual([studio])
    expect(placed.whole).toEqual([])
  })

  it('keeps every other doubt on the whole article', () => {
    const gone = { code: 'flag' as const, kind: 'name', quote: 'Bones' }
    const type = { code: 'type' as const }
    const placed = placeDoubts([gone, type, date], fields)

    expect(placed.whole).toEqual([gone, type])
    const shown = [...placed.byField.values()].flat().length
    expect(shown + placed.whole.length).toBe(3)
  })
})

describe('shortReason', () => {
  it.each([
    ['obituary', 'Obituary: confirm it'],
    ['interview', 'Interview: confirm it'],
    ['industry', 'Industry news: confirm it'],
    ['other', 'Other news: confirm it'],
  ] as const)('gives a %s its own words', (type, label) => {
    const doubts = [{ code: 'type' as const }, { code: 'no-entry' as const }]

    expect(shortReason(doubts, type)).toBe(label)
  })

  it.each([
    [[{ code: 'no-artwork' }, date], 'Check the date'],
    [[{ code: 'no-artwork' }, { code: 'no-entry' }], 'Pick a catalog entry'],
    [[{ code: 'headline', kind: 'name' }], 'Check a name'],
    [[{ code: 'auto-off' }], 'Ready to publish'],
    [[], 'Ready to publish'],
  ] as const)('names the most important of %j', (doubts, label) => {
    expect(shortReason(doubts as never)).toBe(label)
  })
})

describe('evidenceFor', () => {
  const facts = [
    { name: 'studio', value: 'Madhouse', sources: [] },
    { name: 'dates', value: '2026-10-01', sources: [] },
  ]

  it('shows the dates for a date, written out', () => {
    expect(evidenceFor(date, facts)).toEqual([
      { name: 'Date given', value: 'October 1, 2026', sources: [] },
    ])
  })

  it('shows what there is when nothing matches the kind', () => {
    const claim = { code: 'reading' as const, kind: 'claim' }
    expect(evidenceFor(claim, facts)).toHaveLength(2)
  })
})
