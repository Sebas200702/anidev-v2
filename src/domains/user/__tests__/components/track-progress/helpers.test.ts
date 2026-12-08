import { describe, expect, it } from 'vitest'
import {
  formatProgressLabel,
  getProgressPercent,
} from '@user/components/track-progress/helpers'

describe('getProgressPercent', () => {
  it('rounds the watched share of the total', () => {
    expect(getProgressPercent(1, 3)).toBe(33)
  })

  it('clamps above the total to 100', () => {
    expect(getProgressPercent(30, 24)).toBe(100)
  })

  it('clamps negative counts to 0', () => {
    expect(getProgressPercent(-2, 24)).toBe(0)
  })

  it('is 0 when the total is unknown', () => {
    expect(getProgressPercent(5, 0)).toBe(0)
  })
})

describe('formatProgressLabel', () => {
  it('shows watched over total', () => {
    expect(formatProgressLabel(3, 12)).toBe('3 / 12 episodes')
  })

  it('shows only the watched count when the total is unknown', () => {
    expect(formatProgressLabel(4, 0)).toBe('4 episodes')
  })
})
