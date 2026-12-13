/**
 * Unit tests for the episode video visibility rule.
 *
 * @module domains/player/__tests__/utils/frame-visibility
 */
import {
  getHiddenFrameClass,
  isVideoShown,
} from '@player/utils/frame-visibility'
import { describe, expect, it } from 'vitest'

describe('isVideoShown', () => {
  it('keeps the artwork while an episode loads, fails or is idle', () => {
    expect(isVideoShown('episode', 'loading', 0, true)).toBe(false)
    expect(isVideoShown('episode', 'error', 0, true)).toBe(false)
    expect(isVideoShown('episode', 'idle', 0, true)).toBe(false)
    expect(isVideoShown('episode', 'paused', 0, true)).toBe(false)
  })

  it('shows the video once it plays, ended, or paused with a known duration', () => {
    expect(isVideoShown('episode', 'playing', 0, true)).toBe(true)
    expect(isVideoShown('episode', 'ended', 1400, true)).toBe(true)
    expect(isVideoShown('episode', 'paused', 1400, true)).toBe(true)
  })

  it('keeps the poster until the first play, even with metadata loaded', () => {
    expect(isVideoShown('episode', 'paused', 1400, false)).toBe(false)
    expect(isVideoShown('episode', 'playing', 1400, false)).toBe(false)
    expect(isVideoShown('episode', 'playing', 1400, true)).toBe(true)
  })

  it('never hides other kinds', () => {
    expect(isVideoShown('music', 'loading', 0, false)).toBe(true)
  })
})

describe('getHiddenFrameClass', () => {
  it('hides the video and the enhancement canvas until the first play', () => {
    const hidden = getHiddenFrameClass('episode', 'paused', 1400, false)
    expect(hidden).toContain('[&_video]:opacity-0')
    expect(hidden).toContain('[&_canvas]:opacity-0')
    expect(getHiddenFrameClass('episode', 'playing', 1400, true)).toBe('')
  })
})
