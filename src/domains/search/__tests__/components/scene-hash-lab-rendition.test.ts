/**
 * Rendition picking of the scene-hash lab.
 *
 * @module domains/search/__tests__/components/scene-hash-lab-rendition
 */
import { describe, expect, it } from 'vitest'
import { pickLevel } from '@search/components/scene-hash-lab/rendition'

const heights = [480, 240, 1080, 720, 360]

describe('pickLevel', () => {
  it('auto releases the pin', () => expect(pickLevel(heights, 'auto')).toBe(-1))
  it('lowest and highest by height, not index', () => {
    expect(pickLevel(heights, 'lowest')).toBe(1)
    expect(pickLevel(heights, 'highest')).toBe(2)
  })
  it('caps to the tallest level at or under the cap', () => {
    expect(pickLevel(heights, 'max-360')).toBe(4)
    expect(pickLevel(heights, 'max-480')).toBe(0)
    expect(pickLevel(heights, 'max-720')).toBe(3)
  })
  it('falls back to the lowest when nothing fits; no levels = auto', () => {
    expect(pickLevel([720, 1080], 'max-360')).toBe(0)
    expect(pickLevel([], 'highest')).toBe(-1)
  })
})
