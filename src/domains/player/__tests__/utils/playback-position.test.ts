import { describe, expect, it } from 'vitest'
import { getPositionAt } from '@player/utils/playback-position'
import type { PlaybackState } from '@player/types'

const state = (overrides: Partial<PlaybackState>): PlaybackState => ({
  uid: 'a',
  status: 'playing',
  positionAt: { position: 10, wallClock: 1_000 },
  rate: 1,
  ...overrides,
})

describe('getPositionAt', () => {
  it('advances a playing item by elapsed wall-clock time and rate', () => {
    expect(getPositionAt(state({}), 3_000)).toBe(12)
    expect(getPositionAt(state({ rate: 2 }), 3_000)).toBe(14)
  })

  it('holds the anchored position while not playing', () => {
    expect(getPositionAt(state({ status: 'paused' }), 9_000)).toBe(10)
  })

  it('never goes backwards when the clock is behind the anchor', () => {
    expect(getPositionAt(state({}), 500)).toBe(10)
  })
})
