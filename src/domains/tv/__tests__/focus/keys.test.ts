/** Specs of the remote key map. */
import { isDirection, readTvKey } from '@tv/focus'
import { describe, expect, it } from 'vitest'

const press = (key: string, keyCode = 0, extra = {}) =>
  readTvKey({
    key,
    keyCode,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...extra,
  })

describe('readTvKey', () => {
  it.each([
    ['ArrowUp', 'up'],
    ['Enter', 'enter'],
    ['Escape', 'back'],
    ['Backspace', 'back'],
    ['GoBack', 'back'],
    ['MediaPlayPause', 'play-pause'],
    ['MediaFastForward', 'forward'],
    ['MediaTrackNext', 'next'],
  ])('reads the name %s', (key, expected) => {
    expect(press(key)).toBe(expected)
  })

  it.each([
    [461, 'back'],
    [10009, 'back'],
    [415, 'play'],
    [10252, 'play-pause'],
    [37, 'left'],
  ])('reads the bare code %i of LG and Samsung', (code, expected) => {
    expect(press('', code)).toBe(expected)
    expect(press('Unidentified', code)).toBe(expected)
  })

  it('leaves typing and browser shortcuts alone', () => {
    expect(press('a', 65)).toBeUndefined()
    // `%` and `'` share their codes with the arrows.
    expect(press("'", 39)).toBeUndefined()
    expect(press('ArrowLeft', 37, { altKey: true })).toBeUndefined()
  })

  it('tells the arrows from the other keys', () => {
    expect(isDirection('left')).toBe(true)
    expect(isDirection('enter')).toBe(false)
    expect(isDirection(undefined)).toBe(false)
  })
})
