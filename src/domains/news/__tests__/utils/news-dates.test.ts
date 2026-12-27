import { describe, expect, it } from 'vitest'
import {
  agoParts,
  dayTitle,
  groupByDay,
  longDate,
} from '@news/utils/news-dates'

const at = (iso: string) => ({ publishedAt: iso })

describe('news dates', () => {
  it('groups by UTC day keeping the order', () => {
    const groups = groupByDay([
      at('2026-12-26T02:00:00.000Z'),
      at('2026-12-25T23:00:00.000Z'),
      at('2026-12-25T01:00:00.000Z'),
    ])
    expect(groups.map((g) => [g.day, g.items.length])).toEqual([
      ['2026-12-26', 1],
      ['2026-12-25', 2],
    ])
  })

  it('writes dates that do not go stale', () => {
    expect(dayTitle('2026-12-24')).toBe('Thu, Dec 24')
    expect(longDate('2026-12-25T15:00:00.000Z')).toBe('December 25, 2026')
  })

  it('counts minutes, hours and days, and gives up after a month', () => {
    const now = Date.parse('2026-12-26T12:00:00Z')
    expect(agoParts('2026-12-26T11:59:40Z', now)).toEqual([
      '1m',
      '1 minute ago',
    ])
    expect(agoParts('2026-12-26T07:00:00Z', now)).toEqual(['5h', '5 hours ago'])
    expect(agoParts('2026-12-25T11:00:00Z', now)).toEqual(['1d', '1 day ago'])
    expect(agoParts('2026-11-01T00:00:00Z', now)).toBeNull()
  })
})
