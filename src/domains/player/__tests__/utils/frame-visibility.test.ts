/**
 * Unit tests for the episode video visibility rule.
 *
 * @module domains/player/__tests__/utils/frame-visibility
 */
import { isVideoShown } from '@player/utils/frame-visibility'
import { describe, expect, it } from 'vitest'

describe('isVideoShown', () => {
  it('keeps the artwork while an episode loads, fails or is idle', () => {
    expect(isVideoShown('episode', 'loading', 0)).toBe(false)
    expect(isVideoShown('episode', 'error', 0)).toBe(false)
    expect(isVideoShown('episode', 'idle', 0)).toBe(false)
    expect(isVideoShown('episode', 'paused', 0)).toBe(false)
  })

  it('shows the video once it plays, ended, or paused with a known duration', () => {
    expect(isVideoShown('episode', 'playing', 0)).toBe(true)
    expect(isVideoShown('episode', 'ended', 1400)).toBe(true)
    expect(isVideoShown('episode', 'paused', 1400)).toBe(true)
  })

  it('never hides other kinds', () => {
    expect(isVideoShown('music', 'loading', 0)).toBe(true)
  })
})
