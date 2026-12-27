import { describe, expect, it } from 'vitest'
import {
  bannerSizes,
  picturePriority,
  STRIP_BANNER_SIZES,
} from '@components/picture/priority'

describe('picturePriority', () => {
  it('loads the images inside the first row eagerly', () => {
    expect(picturePriority(0, 3)).toEqual({
      loading: 'eager',
      fetchPriority: 'auto',
    })
    expect(picturePriority(2, 3)).toEqual({
      loading: 'eager',
      fetchPriority: 'auto',
    })
  })

  it('leaves later images to the lazy defaults', () => {
    expect(picturePriority(3, 3)).toEqual({})
    expect(picturePriority(0, 0)).toEqual({})
  })
})

describe('bannerSizes', () => {
  it('asks for the cropped width of a strip banner', () => {
    expect(bannerSizes('/media/manga/1/banner')).toBe(STRIP_BANNER_SIZES)
    expect(bannerSizes('/media/anime/1/banner?v=2')).toBe(STRIP_BANNER_SIZES)
  })

  it('keeps the viewport width for a 16:9 backdrop', () => {
    expect(bannerSizes('/media/anime/1/background')).toBe('100vw')
  })
})
