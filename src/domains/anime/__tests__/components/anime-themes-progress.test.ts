/**
 * Unit tests for the theme preview progress helpers.
 *
 * @module domains/anime/__tests__/components/anime-themes-progress
 */
import { describe, expect, it } from 'vitest'
import {
  formatPlaybackTime,
  getProgressPercent,
} from '@anime/components/anime-themes/progress'

describe('formatPlaybackTime', () => {
  it('prints minutes and zero-padded seconds', () => {
    expect(formatPlaybackTime(0)).toBe('0:00')
    expect(formatPlaybackTime(12.7)).toBe('0:12')
    expect(formatPlaybackTime(75)).toBe('1:15')
  })

  it('treats a missing or broken time as zero', () => {
    expect(formatPlaybackTime(Number.NaN)).toBe('0:00')
    expect(formatPlaybackTime(-3)).toBe('0:00')
  })
})

describe('getProgressPercent', () => {
  it('turns the position into a CSS percentage', () => {
    expect(getProgressPercent(15, 30)).toBe('50%')
    expect(getProgressPercent(30, 30)).toBe('100%')
  })

  it('is 0% before the duration is known', () => {
    expect(getProgressPercent(5, Number.NaN)).toBe('0%')
    expect(getProgressPercent(5, 0)).toBe('0%')
    expect(getProgressPercent(5, Number.POSITIVE_INFINITY)).toBe('0%')
  })
})
