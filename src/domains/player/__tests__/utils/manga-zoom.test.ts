/**
 * Unit tests for the reader's zoom and pan math.
 *
 * @module domains/player/__tests__/utils/manga-zoom
 */
import {
  clampPan,
  fitScale,
  nextDoubleTapZoom,
  pinchDistance,
  zoomAround,
} from '@player/utils/manga-zoom'
import { describe, expect, it } from 'vitest'

const viewport = { width: 400, height: 600 }
const origin = { zoom: 1, pan: { x: 0, y: 0 } }

describe('fitScale', () => {
  it('fits the width, the height or keeps the original size', () => {
    const page = { width: 800, height: 1000 }
    expect(fitScale('width', viewport, page)).toBe(0.5)
    expect(fitScale('height', viewport, page)).toBe(0.6)
    expect(fitScale('original', viewport, page)).toBe(1)
  })

  it('is 1 for an unmeasured page', () => {
    expect(fitScale('width', viewport, { width: 0, height: 0 })).toBe(1)
  })
})

describe('clampPan', () => {
  it('centres content smaller than the viewport', () => {
    const small = { width: 200, height: 300 }
    expect(clampPan({ x: 50, y: 50 }, viewport, small)).toEqual({ x: 0, y: 0 })
  })

  it('limits the pan to the overflow on each side', () => {
    const big = { width: 800, height: 1200 }
    expect(clampPan({ x: 999, y: -999 }, viewport, big)).toEqual({
      x: 200,
      y: -300,
    })
  })
})

describe('zoomAround', () => {
  it('keeps the point under the cursor fixed', () => {
    const next = zoomAround(origin, 2, { x: 100, y: 0 })
    expect(next.zoom).toBe(2)
    expect(next.pan.x).toBe(-100)
  })

  it('clamps the zoom between 1 and 5', () => {
    expect(zoomAround(origin, 50, { x: 0, y: 0 }).zoom).toBe(5)
    expect(zoomAround(origin, 0.1, { x: 0, y: 0 }).zoom).toBe(1)
  })
})

describe('nextDoubleTapZoom', () => {
  it('zooms in from the fit and back out from a zoomed page', () => {
    expect(nextDoubleTapZoom(1)).toBe(2.5)
    expect(nextDoubleTapZoom(2.5)).toBe(1)
  })
})

describe('pinchDistance', () => {
  it('is the distance between two pointers', () => {
    expect(pinchDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })
})
