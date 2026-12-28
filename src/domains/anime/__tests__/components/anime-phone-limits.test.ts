/**
 * @module domains/anime/__tests__/components/anime-phone-limits
 */
import {
  getDetailCardGrid,
  getPhoneHideClass,
  OVERVIEW_PHONE_LIMITS,
  OVERVIEW_SUMMARY_LIMITS,
  summarizeItems,
} from '@anime/utils/anime-detail-tab'
import { describe, expect, it } from 'vitest'

describe('Overview phone limits', () => {
  it('shows the card counts of the phone board', () => {
    expect(OVERVIEW_PHONE_LIMITS).toEqual({
      characters: 4,
      related: 2,
      staff: 4,
    })
  })

  it('fills one row of the board on the summaries', () => {
    expect(OVERVIEW_SUMMARY_LIMITS).toMatchObject({
      characters: 4,
      related: 4,
      staff: 4,
    })
    expect(getDetailCardGrid('row', false)).toBe('grid-cols-2 @lg:grid-cols-4')
  })

  it('hides the cards past the limit on phones only', () => {
    expect(getPhoneHideClass(2)).toBe('max-md:[&>li:nth-child(n+3)]:hidden')
    expect(getPhoneHideClass(4)).toBe('max-md:[&>li:nth-child(n+5)]:hidden')
    expect(getPhoneHideClass(undefined)).toBe('')
  })

  it('keeps "View all" when only phones cut the list', () => {
    expect(summarizeItems([1, 2, 3], 6, 2).hasMore).toBe(true)
    expect(summarizeItems([1, 2], 6, 2).hasMore).toBe(false)
  })
})
