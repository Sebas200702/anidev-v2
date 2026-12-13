/**
 * The centered ring also shows while a playing episode stalls.
 *
 * @module domains/player/__tests__/components/buffering-ring
 */
import { isRingShown } from '@player/components/MediaShell/BufferingRing'
import { describe, expect, it } from 'vitest'

describe('isRingShown', () => {
  it('shows for a stalled playing episode', () => {
    expect(isRingShown('episode', 'playing', true)).toBe(true)
  })
  it('stays away when nothing stalled, paused, or not an episode', () => {
    expect(isRingShown('episode', 'playing', false)).toBe(false)
    expect(isRingShown('episode', 'paused', true)).toBe(false)
    expect(isRingShown('music', 'playing', true)).toBe(false)
  })
  it('leaves the loading cover to the cover itself', () => {
    expect(isRingShown('episode', 'loading', true)).toBe(false)
  })
})
