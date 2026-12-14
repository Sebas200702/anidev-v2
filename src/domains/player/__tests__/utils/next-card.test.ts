/**
 * When the next-episode card shows: in the last seconds of playback, not
 * only once the episode ended.
 *
 * @module domains/player/__tests__/utils/next-card
 */
import { isNextCardDue, NEXT_CARD_LEAD_S } from '@player/utils/next-card'
import { describe, expect, it } from 'vitest'

const base = { status: 'playing' as const, duration: 1440, hasNext: true }

describe('isNextCardDue', () => {
  it('shows in the last seconds while it still plays', () => {
    expect(isNextCardDue({ ...base, position: 1440 - NEXT_CARD_LEAD_S })).toBe(
      true
    )
    expect(
      isNextCardDue({ ...base, position: 1440 - NEXT_CARD_LEAD_S - 1 })
    ).toBe(false)
  })

  it('shows once it ended', () => {
    expect(isNextCardDue({ ...base, status: 'ended', position: 0 })).toBe(true)
  })

  it('needs a next episode and a known, long enough length', () => {
    expect(isNextCardDue({ ...base, hasNext: false, position: 1435 })).toBe(
      false
    )
    expect(isNextCardDue({ ...base, duration: 0, position: 0 })).toBe(false)
    expect(isNextCardDue({ ...base, duration: 30, position: 25 })).toBe(false)
  })
})
