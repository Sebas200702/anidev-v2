/**
 * A wheel over the manga reader pans the page only while it can move; at an
 * edge the wheel goes back to scrolling the document.
 *
 * @module domains/player/__tests__/utils/manga-wheel-pan
 */
import { getWheelPan } from '@player/utils/manga-zoom'
import { describe, expect, it } from 'vitest'

const viewport = { width: 400, height: 600 }
const tall = { width: 400, height: 1000 }

describe('getWheelPan', () => {
  it('pans inside the page while there is room', () => {
    expect(getWheelPan({ x: 0, y: 200 }, 0, 100, viewport, tall)).toEqual({
      x: 0,
      y: 100,
    })
  })

  it('lets the page scroll once the bottom edge is reached', () => {
    expect(getWheelPan({ x: 0, y: -200 }, 0, 100, viewport, tall)).toBeNull()
  })

  it('lets the page scroll when the page fits', () => {
    expect(getWheelPan({ x: 0, y: 0 }, 0, 100, viewport, viewport)).toBeNull()
  })
})
