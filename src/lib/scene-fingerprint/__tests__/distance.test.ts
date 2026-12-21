import { describe, expect, it } from 'vitest'
import {
  l2Distance,
  mpeg7Distance,
  traceMoeSimilarity,
} from '@lib/scene-fingerprint/distance'
import { REFERENCE } from './support/frames'

describe('distance', () => {
  it('l2Distance is the Euclidean norm of the difference', () => {
    expect(l2Distance([0, 0, 0], [3, 4, 0])).toBe(5)
    expect(l2Distance(REFERENCE.gradient, REFERENCE.gradient)).toBe(0)
  })

  it('l2Distance rejects vectors of different length', () => {
    expect(() => l2Distance([1], [1, 2])).toThrow(/length/)
  })

  it('traceMoeSimilarity is (255 - d) / 255 clamped to [0, 1]', () => {
    expect(traceMoeSimilarity(0)).toBe(1)
    expect(traceMoeSimilarity(255)).toBe(0)
    expect(traceMoeSimilarity(51)).toBeCloseTo(0.8, 10)
    expect(traceMoeSimilarity(-5)).toBe(1)
    expect(traceMoeSimilarity(900)).toBe(0)
  })

  it('mpeg7Distance equals the original weighted ColorLayout.distance', () => {
    expect(mpeg7Distance(REFERENCE.gradient, REFERENCE.blocks)).toBeCloseTo(
      REFERENCE.mpeg7Distance,
      9
    )
  })
})
