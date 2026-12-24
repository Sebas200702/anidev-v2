/**
 * Unit tests for the mini-player geometry.
 *
 * @module domains/player/__tests__/utils/mini-position
 */
import {
  describePosition,
  moveByKey,
  nearestCorner,
  placePosition,
  toPercent,
  toPixels,
} from '@player/utils/mini-position'
import { describe, expect, it } from 'vitest'

const frame = {
  viewport: { width: 1440, height: 900 },
  size: { width: 320, height: 270 },
  topInset: 72,
}

describe('nearestCorner', () => {
  it('is the quarter of the screen the card was dropped in', () => {
    expect(nearestCorner({ x: 10, y: 20 })).toBe('top-left')
    expect(nearestCorner({ x: 90, y: 49 })).toBe('top-right')
    expect(nearestCorner({ x: 49, y: 50 })).toBe('bottom-left')
    expect(nearestCorner({ x: 50, y: 100 })).toBe('bottom-right')
  })
})

describe('toPixels / toPercent', () => {
  it('puts 100% at the bottom-right corner, inset 16px', () => {
    expect(toPixels({ x: 100, y: 100 }, frame)).toEqual({
      left: 1440 - 320 - 16,
      top: 900 - 270 - 16,
    })
  })

  it('puts 0% below the header, inset 16px from the left', () => {
    expect(toPixels({ x: 0, y: 0 }, frame)).toEqual({ left: 16, top: 72 })
  })

  it('round-trips a position', () => {
    const pixels = toPixels({ x: 37, y: 62 }, frame)
    const percent = toPercent(pixels, frame)
    expect(percent.x).toBeCloseTo(37)
    expect(percent.y).toBeCloseTo(62)
  })

  it('clamps positions outside the viewport', () => {
    expect(toPercent({ left: -500, top: 5000 }, frame)).toEqual({
      x: 0,
      y: 100,
    })
  })
})

describe('placePosition', () => {
  it('puts the card in the chosen corner wherever it was dropped', () => {
    expect(placePosition({ x: 70, y: 20 }, 'top-left')).toEqual({ x: 0, y: 0 })
    expect(placePosition({ x: 70, y: 20 }, 'bottom-right')).toEqual({
      x: 100,
      y: 100,
    })
  })

  it('leaves a free position untouched', () => {
    expect(placePosition({ x: 33, y: 44 }, 'free')).toEqual({ x: 33, y: 44 })
  })
})

describe('moveByKey', () => {
  it('moves 16px per arrow press', () => {
    const next = moveByKey({ x: 50, y: 50 }, 'ArrowLeft', false, frame)
    const before = toPixels({ x: 50, y: 50 }, frame)
    expect(toPixels(next, frame).left).toBeCloseTo(before.left - 16)
    expect(toPixels(next, frame).top).toBeCloseTo(before.top)
  })

  it('jumps to a corner with shift', () => {
    expect(moveByKey({ x: 50, y: 50 }, 'ArrowUp', true, frame).y).toBe(0)
    expect(moveByKey({ x: 50, y: 50 }, 'ArrowRight', true, frame).x).toBe(100)
  })
})

describe('describePosition', () => {
  it('names corners and the middle', () => {
    expect(describePosition({ x: 100, y: 100 })).toBe('abajo a la derecha')
    expect(describePosition({ x: 0, y: 0 })).toBe('arriba a la izquierda')
    expect(describePosition({ x: 50, y: 50 })).toBe('en el centro')
  })
})
