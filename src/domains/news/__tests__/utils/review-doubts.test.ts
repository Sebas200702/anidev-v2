import { describe, expect, it } from 'vitest'
import { shortReason } from '@news/utils/review-doubts'

const date = {
  code: 'reading' as const,
  kind: 'date',
  quote: 'October 1, 2026',
}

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
