/** Specs of seeking with the arrows. */
import { getScrubStep, moveScrub } from '@tv/player/scrub'
import { describe, expect, it } from 'vitest'

describe('scrub', () => {
  it('moves ten seconds per press and speeds up while held', () => {
    expect([0, 5, 10, 24, 90].map(getScrubStep)).toEqual([10, 10, 30, 60, 60])
  })

  it('stays inside the episode', () => {
    const base = { duration: 100, repeats: 0 }
    expect(moveScrub({ ...base, from: 4, direction: -1 })).toBe(0)
    expect(moveScrub({ ...base, from: 95, direction: 1 })).toBe(99)
    expect(moveScrub({ ...base, from: 50, direction: 1 })).toBe(60)
  })

  it('does nothing before the duration is known', () => {
    expect(moveScrub({ from: 0, duration: 0, direction: 1, repeats: 0 })).toBe(
      0
    )
  })
})
