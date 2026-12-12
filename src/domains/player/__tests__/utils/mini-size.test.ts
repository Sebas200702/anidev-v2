/**
 * Unit tests for the mini-player width rules.
 *
 * @module domains/player/__tests__/utils/mini-size
 */
import {
  MINI_LARGE_WIDTH_PX,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
  MINI_WIDTH_PX,
} from '@player/constants'
import { clampWidth, resizeWidth, toggleWidth } from '@player/utils/mini-size'
import { describe, expect, it } from 'vitest'

describe('clampWidth', () => {
  it('keeps the width between the minimum and the maximum', () => {
    expect(clampWidth(100, 1440)).toBe(MINI_MIN_WIDTH_PX)
    expect(clampWidth(900, 1440)).toBe(MINI_MAX_WIDTH_PX)
    expect(clampWidth(400, 1440)).toBe(400)
  })

  it('never exceeds a narrow viewport minus the margins', () => {
    expect(clampWidth(500, 400)).toBe(368)
  })
})

describe('resizeWidth', () => {
  it('grows and shrinks with the pointer travel, within limits', () => {
    expect(resizeWidth(320, 60, 1440)).toBe(380)
    expect(resizeWidth(320, -200, 1440)).toBe(MINI_MIN_WIDTH_PX)
    expect(resizeWidth(320, 900, 1440)).toBe(MINI_MAX_WIDTH_PX)
  })
})

describe('toggleWidth', () => {
  it('switches between the small and the large width', () => {
    expect(toggleWidth(MINI_WIDTH_PX, 1440)).toBe(MINI_LARGE_WIDTH_PX)
    expect(toggleWidth(MINI_LARGE_WIDTH_PX, 1440)).toBe(MINI_WIDTH_PX)
    expect(toggleWidth(560, 1440)).toBe(MINI_WIDTH_PX)
  })
})
