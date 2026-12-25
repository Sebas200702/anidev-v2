/**
 * Where the anchored confirmation goes (S2).
 *
 * @module shared/__tests__/components/confirm/placement
 */
import { placeConfirm } from '@components/confirm/placement'
import { describe, expect, it } from 'vitest'

const viewport = { width: 1000, height: 700 }
const box = { width: 320, height: 200 }
const rect = (left: number, top: number, width = 100, height = 40) => ({
  left,
  top,
  width,
  height,
})

describe('placeConfirm', () => {
  it('goes below, right edges aligned, caret under the anchor middle', () => {
    expect(placeConfirm(rect(600, 100), box, viewport)).toEqual({
      side: 'below',
      left: 380,
      top: 152,
      caretLeft: 270,
    })
  })

  it('flips above when there is no room below', () => {
    expect(placeConfirm(rect(600, 600), box, viewport)).toMatchObject({
      side: 'above',
      top: 388,
    })
  })

  it('stays inside the viewport at both edges', () => {
    expect(placeConfirm(rect(0, 100, 44), box, viewport)).toMatchObject({
      left: 8,
      caretLeft: 16,
    })
    expect(placeConfirm(rect(980, 100), box, viewport)).toMatchObject({
      left: 672,
      caretLeft: 304,
    })
  })

  it('gives up when it fits neither way', () => {
    expect(
      placeConfirm(rect(100, 150), box, { width: 1000, height: 300 })
    ).toBeNull()
  })
})
