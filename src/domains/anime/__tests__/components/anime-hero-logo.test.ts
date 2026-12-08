import { describe, expect, it } from 'vitest'
import { isBrokenImage } from '@anime/components/anime-hero/logo'

describe('isBrokenImage', () => {
  it('flags an image that finished loading without pixels', () => {
    expect(isBrokenImage({ complete: true, naturalWidth: 0 })).toBe(true)
  })

  it('keeps a loaded or still loading image', () => {
    expect(isBrokenImage({ complete: true, naturalWidth: 800 })).toBe(false)
    expect(isBrokenImage({ complete: false, naturalWidth: 0 })).toBe(false)
  })
})
