/**
 * Unit tests for the anchor drift decision.
 *
 * @module domains/player/__tests__/components/layer-drift
 */
import {
  DRIFT_FRAMES,
  hasDrifted,
  INITIAL_DRIFT,
  stepDrift,
} from '@player/components/MediaShell/layer-drift'
import { describe, expect, it } from 'vitest'

const rect = { left: 10, top: 20, width: 300, height: 200 }

describe('hasDrifted', () => {
  it('accepts sub-pixel and 1px differences', () => {
    expect(hasDrifted({ ...rect, top: 20.6 }, rect)).toBe(false)
    expect(hasDrifted({ ...rect, left: 11 }, rect)).toBe(false)
  })

  it.each(['left', 'top', 'width', 'height'] as const)(
    'flags a %s difference above the tolerance',
    (key) => {
      expect(hasDrifted({ ...rect, [key]: rect[key] + 2 }, rect)).toBe(true)
    }
  )
})

describe('stepDrift', () => {
  it('latches after the configured number of consecutive drifted frames', () => {
    let state = INITIAL_DRIFT
    for (let i = 1; i < DRIFT_FRAMES; i++) {
      state = stepDrift(state, true)
      expect(state.latched).toBe(false)
    }
    expect(stepDrift(state, true).latched).toBe(true)
  })

  it('resets the count on an aligned frame', () => {
    const drifted = stepDrift(stepDrift(INITIAL_DRIFT, true), true)
    expect(stepDrift(drifted, false)).toEqual(INITIAL_DRIFT)
  })

  it('stays latched once latched', () => {
    const latched = { frames: DRIFT_FRAMES, latched: true }
    expect(stepDrift(latched, false)).toBe(latched)
  })
})
