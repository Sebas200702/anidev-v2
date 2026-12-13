/**
 * Unit tests for the reader's zoom and pan math.
 *
 * @module domains/player/__tests__/utils/manga-zoom
 */
import {
  canPan,
  clampPan,
  fitScale,
  getSpreadSize,
  getViewportRect,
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

describe('getSpreadSize', () => {
  it('adds the widths of pages side by side at the tallest height', () => {
    expect(
      getSpreadSize([
        { width: 400, height: 600 },
        { width: 300, height: 700 },
      ])
    ).toEqual({ width: 700, height: 700 })
  })

  it('gives a page that has not loaded the size of its loaded sibling', () => {
    expect(getSpreadSize([{ width: 400, height: 600 }, {}])).toEqual({
      width: 800,
      height: 600,
    })
  })

  it('reserves a default footprint per page while nothing has loaded', () => {
    const { width, height } = getSpreadSize([{}, {}])
    expect(width).toBe(2 * (width / 2))
    expect(width / 2 / height).toBeCloseTo(0.7, 1)
  })

  it('keeps a single unmeasured page unmeasured', () => {
    expect(getSpreadSize([{}])).toEqual({ width: 0, height: 0 })
  })
})

describe('getViewportRect', () => {
  const viewport = { width: 400, height: 600 }
  const content = { width: 400, height: 600 }

  it('covers the whole page at zoom 1', () => {
    expect(getViewportRect(viewport, content, 1, { x: 0, y: 0 })).toEqual({
      left: 0,
      top: 0,
      width: 1,
      height: 1,
    })
  })

  it('shrinks with the zoom and sits in the middle when centred', () => {
    const rect = getViewportRect(viewport, content, 2, { x: 0, y: 0 })
    expect(rect.width).toBeCloseTo(0.5)
    expect(rect.height).toBeCloseTo(0.5)
    expect(rect.left).toBeCloseTo(0.25)
    expect(rect.top).toBeCloseTo(0.25)
  })

  it('follows the pan: panning right reveals the left of the page', () => {
    const rect = getViewportRect(viewport, content, 2, { x: 200, y: -300 })
    expect(rect.left).toBeCloseTo(0)
    expect(rect.top).toBeCloseTo(0.5)
  })

  it('stays inside the page', () => {
    const rect = getViewportRect(viewport, content, 2, { x: 999, y: 999 })
    expect(rect.left).toBe(0)
    expect(rect.top).toBe(0)
  })
})

describe('canPan', () => {
  const view = { width: 400, height: 600 }

  it('is false when the scaled page fits the frame', () => {
    expect(canPan(view, { width: 300, height: 500 }, 1)).toBe(false)
  })

  it('is true for a page wider or taller than the frame (original fit)', () => {
    expect(canPan(view, { width: 900, height: 500 }, 1)).toBe(true)
    expect(canPan(view, { width: 300, height: 900 }, 1)).toBe(true)
  })

  it('is true once zoomed past the frame', () => {
    expect(canPan(view, { width: 300, height: 500 }, 2)).toBe(true)
  })
})
