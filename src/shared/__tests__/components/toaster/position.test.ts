/**
 * Where the desktop toasts sit around the mini player (S1).
 *
 * @module shared/__tests__/components/toaster/position
 */
import { placeAroundMini } from '@components/toaster/position'
import { describe, expect, it } from 'vitest'

const viewport = { width: 1280, height: 800 }
const rect = (left: number, top: number, width = 320, height = 260) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
})

describe('placeAroundMini', () => {
  it('keeps the default corner without a mini player', () => {
    expect(placeAroundMini(undefined, viewport)).toEqual({})
    expect(placeAroundMini(rect(0, 0, 0, 0), viewport)).toEqual({})
  })

  it('sits above a mini player in the bottom right', () => {
    expect(placeAroundMini(rect(944, 524), viewport)).toEqual({ bottom: 284 })
  })

  it('ignores one that is elsewhere', () => {
    expect(placeAroundMini(rect(16, 524), viewport)).toEqual({})
    expect(placeAroundMini(rect(944, 80), viewport)).toEqual({})
  })

  it('moves beside one too tall to sit above', () => {
    expect(placeAroundMini(rect(704, 200, 560, 584), viewport)).toEqual({
      right: 584,
    })
  })
})
