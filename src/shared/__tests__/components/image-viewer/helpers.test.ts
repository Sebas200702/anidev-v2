import { describe, expect, it } from 'vitest'
import {
  clampPan,
  clampZoom,
  formatCounter,
  formatZoom,
  getKeyAction,
  normalizeRotation,
  pinchZoom,
  rotateBy,
  stepZoom,
  toggleZoom,
  toTransform,
  wheelZoom,
  wrapIndex,
} from '@components/image-viewer/helpers'

describe('zoom math', () => {
  it('clamps zoom between 1 and 5', () => {
    expect(clampZoom(0.2)).toBe(1)
    expect(clampZoom(9)).toBe(5)
    expect(clampZoom(2.5)).toBe(2.5)
  })

  it('steps zoom in and out by half a unit, within limits', () => {
    expect(stepZoom(1, 1)).toBe(1.5)
    expect(stepZoom(2, -1)).toBe(1.5)
    expect(stepZoom(1, -1)).toBe(1)
    expect(stepZoom(5, 1)).toBe(5)
  })

  it('zooms in on wheel up and out on wheel down', () => {
    expect(wheelZoom(1, -100)).toBe(1.25)
    expect(wheelZoom(2, 100)).toBe(1.75)
    expect(wheelZoom(2, 0)).toBe(2)
  })

  it('scales zoom with the pinch distance ratio', () => {
    expect(pinchZoom(1, 100, 200)).toBe(2)
    expect(pinchZoom(2, 200, 100)).toBe(1)
    expect(pinchZoom(4, 100, 400)).toBe(5)
    expect(pinchZoom(2, 0, 100)).toBe(2)
  })

  it('toggles between fit and a close-up on double tap', () => {
    expect(toggleZoom(1)).toBe(2.5)
    expect(toggleZoom(1.5)).toBe(1)
  })
})

describe('rotation', () => {
  it('rotates in cumulative quarter turns so CSS never spins backwards', () => {
    expect(rotateBy(0, 1)).toBe(90)
    expect(rotateBy(0, -1)).toBe(-90)
    expect(rotateBy(270, 1)).toBe(360)
  })

  it('normalizes an angle to [0, 360)', () => {
    expect(normalizeRotation(-90)).toBe(270)
    expect(normalizeRotation(360)).toBe(0)
    expect(normalizeRotation(450)).toBe(90)
  })
})

describe('clampPan', () => {
  const base = { viewport: { width: 1000, height: 800 } }

  it('centers an image that fits the viewport', () => {
    const bounds = { ...base, image: { width: 500, height: 400 }, zoom: 1 }
    expect(clampPan({ x: 120, y: -40 }, { ...bounds, rotation: 0 })).toEqual({
      x: 0,
      y: 0,
    })
  })

  it('limits the pan to the overflowing half of the scaled image', () => {
    const bounds = {
      ...base,
      image: { width: 500, height: 400 },
      zoom: 3,
      rotation: 0,
    }
    // scaled 1500×1200 → max x (1500-1000)/2 = 250, max y (1200-800)/2 = 200
    expect(clampPan({ x: 900, y: -900 }, bounds)).toEqual({ x: 250, y: -200 })
    expect(clampPan({ x: 100, y: 50 }, bounds)).toEqual({ x: 100, y: 50 })
  })

  it('swaps the image axes on any odd quarter turn', () => {
    const bounds = {
      ...base,
      image: { width: 800, height: 200 },
      zoom: 2,
      rotation: -270,
    }
    expect(clampPan({ x: 300, y: 999 }, bounds)).toEqual({ x: 0, y: 400 })
  })

  it('swaps the image axes on a quarter turn', () => {
    const bounds = {
      ...base,
      image: { width: 800, height: 200 },
      zoom: 2,
      rotation: 90,
    }
    // rotated footprint 200×800 → scaled 400×1600 → x locked, max y 400
    expect(clampPan({ x: 300, y: 999 }, bounds)).toEqual({ x: 0, y: 400 })
  })
})

describe('wrapIndex', () => {
  it('wraps around both ends', () => {
    expect(wrapIndex(3, 3)).toBe(0)
    expect(wrapIndex(-1, 3)).toBe(2)
    expect(wrapIndex(1, 3)).toBe(1)
    expect(wrapIndex(4, 0)).toBe(0)
  })
})

describe('formatting', () => {
  it('formats the counter one-based', () => {
    expect(formatCounter(2, 12)).toBe('3 / 12')
  })

  it('formats zoom as a rounded percentage', () => {
    expect(formatZoom(1.25)).toBe('125%')
  })

  it('builds the CSS transform in translate → scale → rotate order', () => {
    expect(toTransform({ pan: { x: 10, y: -5 }, zoom: 2, rotation: 90 })).toBe(
      'translate(10px, -5px) scale(2) rotate(90deg)'
    )
  })
})

describe('getKeyAction', () => {
  it('maps the viewer shortcuts', () => {
    expect(getKeyAction('ArrowRight')).toBe('next')
    expect(getKeyAction('ArrowLeft')).toBe('prev')
    expect(getKeyAction('+')).toBe('zoomIn')
    expect(getKeyAction('=')).toBe('zoomIn')
    expect(getKeyAction('-')).toBe('zoomOut')
    expect(getKeyAction('0')).toBe('reset')
    expect(getKeyAction('r')).toBe('rotateRight')
    expect(getKeyAction('R')).toBe('rotateLeft')
  })

  it('ignores unrelated keys', () => {
    expect(getKeyAction('a')).toBeUndefined()
    expect(getKeyAction('Escape')).toBeUndefined()
  })
})
