import { describe, expect, it } from 'vitest'
import {
  negativeOutcome,
  operatingThreshold,
} from '@lib/scene-fingerprint/negative-metrics'

describe('negativeOutcome', () => {
  it('flags the related anime, any other anime, or no answer', () => {
    expect(negativeOutcome(5, [5, 9])).toBe('related')
    expect(negativeOutcome(7, [5, 9])).toBe('other')
    expect(negativeOutcome(7, [])).toBe('other')
    expect(negativeOutcome(undefined, [5])).toBe('none')
  })
})

describe('operatingThreshold', () => {
  it('is the distance that covers the requested share of correct positives', () => {
    const d = Array.from({ length: 100 }, (_, i) => i + 1)
    expect(operatingThreshold(d, 0.95)).toBe(95)
    expect(operatingThreshold([3, 1, 2], 1)).toBe(3)
  })

  it('is null without correct positives', () => {
    expect(operatingThreshold([], 0.95)).toBeNull()
  })
})
