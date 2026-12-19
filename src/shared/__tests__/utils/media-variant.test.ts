/**
 * Unit tests for the `/media` image variants (LQIP and large).
 *
 * @module shared/__tests__/utils/media-variant
 */
import { describe, expect, it } from 'vitest'
import {
  MEDIA_SRCSET_WIDTHS,
  toLargeMediaUrl,
  toLqipUrl,
  mediaWidthsUpTo,
  toMediaSrcSet,
  toSizedMediaUrl,
} from '@utils/media-variant'

describe('toLqipUrl', () => {
  it('asks /media for a tiny low-quality copy', () => {
    expect(toLqipUrl('/media/character/9/image')).toBe(
      '/media/character/9/image?w=16&q=1'
    )
    expect(toLqipUrl('/media/music/1/cover?w=160')).toBe(
      '/media/music/1/cover?w=16&q=1'
    )
  })

  it('keeps the other query params', () => {
    expect(toLqipUrl('/media/anime/1/poster?source=anilist&w=400')).toBe(
      '/media/anime/1/poster?source=anilist&w=16&q=1'
    )
  })

  it('leaves other hosts and empty values alone', () => {
    expect(toLqipUrl('https://cdn.example/a.jpg')).toBe(
      'https://cdn.example/a.jpg'
    )
    expect(toLqipUrl('')).toBe('')
  })
})

describe('toLargeMediaUrl', () => {
  it('swaps the small /media variant for the large one', () => {
    expect(toLargeMediaUrl('/media/manga/2/cover/small')).toBe(
      '/media/manga/2/cover/large'
    )
    expect(toLargeMediaUrl('/media/anime/1/poster/small?w=96')).toBe(
      '/media/anime/1/poster/large?w=96'
    )
    expect(toLargeMediaUrl('/media/character/9/image')).toBe(
      '/media/character/9/image'
    )
  })
})

describe('toSizedMediaUrl', () => {
  it('asks /media for the width the slot draws', () => {
    expect(toSizedMediaUrl('/media/anime/1/poster/small', 96)).toBe(
      '/media/anime/1/poster/small?w=96'
    )
    expect(toSizedMediaUrl('/media/music/1/cover?w=160', 72)).toBe(
      '/media/music/1/cover?w=72'
    )
    expect(toSizedMediaUrl('https://cdn.example/a.jpg', 96)).toBe(
      'https://cdn.example/a.jpg'
    )
  })
})

describe('toMediaSrcSet', () => {
  it('lists one /media width per candidate at the srcset quality', () => {
    expect(toMediaSrcSet('/media/music/1/cover?w=160', [160, 320])).toBe(
      '/media/music/1/cover?w=160&q=70 160w, /media/music/1/cover?w=320&q=70 320w'
    )
  })

  it('keeps the other query params', () => {
    expect(toMediaSrcSet('/media/anime/1/poster?source=anilist', [96])).toBe(
      '/media/anime/1/poster?source=anilist&w=96&q=70 96w'
    )
  })

  it('has no srcset for other hosts', () => {
    expect(toMediaSrcSet('https://cdn.example/a.jpg', [96])).toBeUndefined()
  })
})

describe('mediaWidthsUpTo', () => {
  it('caps the candidates at the source width', () => {
    expect(mediaWidthsUpTo(480)).toEqual([160, 320, 480])
    expect(mediaWidthsUpTo(700)).toEqual([160, 320, 480, 640])
    expect(mediaWidthsUpTo(1280)).toEqual([160, 320, 480, 640, 960, 1280])
  })

  it('offers seven candidate widths', () => {
    expect(MEDIA_SRCSET_WIDTHS).toEqual([
      160, 320, 480, 640, 960, 1280, 1440, 1920,
    ])
  })
})
