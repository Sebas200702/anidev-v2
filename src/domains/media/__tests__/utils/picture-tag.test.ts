import { describe, expect, it } from 'vitest'
import { isPickedSlot, toPictureTag } from '@media/utils/picture-tag'

describe('toPictureTag', () => {
  it('is short, stable and follows the source', () => {
    expect(toPictureTag('https://a/1.jpg')).toMatch(/^[0-9a-z]{1,7}$/)
    expect(toPictureTag('https://a/1.jpg')).toBe(
      toPictureTag('https://a/1.jpg')
    )
    expect(toPictureTag('https://a/1.jpg')).not.toBe(
      toPictureTag('https://a/2.jpg')
    )
  })
})

describe('isPickedSlot', () => {
  it('covers the preferred logo and backdrop only', () => {
    expect(isPickedSlot('clearlogo')).toBe(true)
    expect(isPickedSlot('background', 1)).toBe(true)
    expect(isPickedSlot('background', 2)).toBe(false)
    expect(isPickedSlot('banner')).toBe(false)
  })
})
