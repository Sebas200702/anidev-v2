/**
 * Unit tests for the enhance container sizing rules.
 *
 * @module domains/player/__tests__/utils/enhance-container
 */
import { describe, expect, it } from 'vitest'
import { resolveEnhanceContainer } from '@player/utils/enhance-container'

describe('resolveEnhanceContainer', () => {
  it('waits while the box is unmeasured or still mini-sized', () => {
    expect(resolveEnhanceContainer({ width: 0, height: 0 })).toBeNull()
    expect(resolveEnhanceContainer({ width: 52, height: 77 })).toBeNull()
    expect(resolveEnhanceContainer({ width: 320, height: 40 })).toBeNull()
  })

  it('buckets a real size so tiny resizes do not re-render the page', () => {
    const first = resolveEnhanceContainer({ width: 442, height: 654 })
    const second = resolveEnhanceContainer({ width: 445, height: 657 })
    expect(first).toEqual(second)
  })

  it('never rounds below the real size', () => {
    const size = resolveEnhanceContainer({ width: 442, height: 654 })
    expect(size?.width).toBeGreaterThanOrEqual(442)
    expect(size?.height).toBeGreaterThanOrEqual(654)
  })

  it('returns a new bucket when the box grows (mini to docked to fullscreen)', () => {
    const docked = resolveEnhanceContainer({ width: 442, height: 654 })
    const full = resolveEnhanceContainer({ width: 1100, height: 900 })
    expect(full).not.toEqual(docked)
  })
})
