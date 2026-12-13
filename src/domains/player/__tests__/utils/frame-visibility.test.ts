import { isVideoShown } from '@player/utils/frame-visibility'
import { describe, expect, it } from 'vitest'

describe('isVideoShown during a source switch', () => {
  it('keeps the poster over the frame while loading, even after the first play', () => {
    expect(isVideoShown('episode', 'loading', 1440, true)).toBe(false)
  })

  it('releases the video once the new source plays or is paused with a frame', () => {
    expect(isVideoShown('episode', 'playing', 1440, true)).toBe(true)
    expect(isVideoShown('episode', 'paused', 1440, true)).toBe(true)
  })
})
