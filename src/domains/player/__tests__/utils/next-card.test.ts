/**
 * When the next-episode card shows: in the last seconds of playback, not
 * only once the episode ended.
 *
 * @module domains/player/__tests__/utils/next-card
 */
import {
  isNextCardDue,
  NEXT_CARD_LEAD_S,
  nextCardCountdown,
} from '@player/utils/next-card'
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

describe('nextCardCountdown', () => {
  it('counts the time left in the episode, not a timer of its own', () => {
    const countdown = nextCardCountdown(1435.2, 1440)
    expect(countdown.seconds).toBe(5)
    expect(countdown.remaining).toBeCloseTo(4.8 / NEXT_CARD_LEAD_S)
  })

  it('counts the pause after the end from the start, never back up', () => {
    const left = [1435, 1439, 1440].map(
      (position) => nextCardCountdown(position, 1440, 5).seconds
    )
    expect(left).toEqual([10, 6, 5])
    expect(nextCardCountdown(1430, 1440, 5).remaining).toBe(1)
  })

  it('is at zero once the end is reached', () => {
    expect(nextCardCountdown(1440, 1440)).toEqual({ seconds: 0, remaining: 0 })
  })
})
