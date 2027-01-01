/** Specs of the spatial navigation. */
import { pickNext } from '@tv/focus'
import { describe, expect, it } from 'vitest'

const box = (left: number, top: number, width = 100, height = 150) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
})

describe('pickNext', () => {
  it('moves along a row, one card at a time', () => {
    const row = [box(0, 0), box(220, 0), box(330, 0)]
    expect(pickNext(box(110, 0), row, 'right')).toBe(1)
    expect(pickNext(box(110, 0), row, 'left')).toBe(0)
  })

  it('finds nothing past the last card or above the first row', () => {
    const row = [box(0, 0), box(110, 0)]
    expect(pickNext(box(220, 0), row, 'right')).toBe(-1)
    expect(pickNext(box(220, 0), row, 'up')).toBe(-1)
  })

  it('takes the card right below, not one that is closer to the side', () => {
    const below = [box(0, 200), box(110, 200), box(220, 200)]
    expect(pickNext(box(112, 0), below, 'down')).toBe(1)
  })

  it('does not skip a short row whose cards are on the other side', () => {
    const short = box(0, 200)
    const aligned = box(880, 400)
    expect(pickNext(box(880, 0), [aligned, short], 'down')).toBe(1)
  })

  it('goes up to the closest row', () => {
    expect(pickNext(box(0, 400), [box(0, 0), box(0, 200)], 'up')).toBe(1)
  })

  it('stays on the line for left and right', () => {
    const lowerRow = box(110, 200)
    const sameRow = box(400, 10)
    expect(pickNext(box(0, 0), [lowerRow, sameRow], 'right')).toBe(1)
  })

  it('reaches a shorter column when nothing faces the focused row', () => {
    const column = [box(300, 0, 100, 40), box(300, 50, 100, 40)]
    expect(pickNext(box(0, 400, 100, 40), column, 'right')).toBe(1)
  })

  it('accepts cards that overlap a little, as a scaled one does', () => {
    expect(pickNext(box(-5, -5, 110, 160), [box(100, 0)], 'right')).toBe(0)
  })

  it('starts on the left under a bar as wide as the screen', () => {
    const row = [box(0, 200), box(110, 200), box(220, 200), box(330, 200)]
    expect(pickNext(box(0, 0, 900, 40), row, 'down')).toBe(0)
  })
})
