/**
 * Unit tests for the `/media` image variants (LQIP and large).
 *
 * @module shared/__tests__/utils/media-variant
 */
import { describe, expect, it } from 'vitest'
import {
  toLargeMediaUrl,
  toLqipUrl,
  toSizedMediaUrl,
} from '@utils/media-variant'

describe('toLqipUrl', () => {
  it('asks /media for a tiny low-quality copy', () => {
    expect(toLqipUrl('/media/character/9/image')).toBe(
      '/media/character/9/image?w=24&q=30'
    )
    expect(toLqipUrl('/media/music/1/cover?w=160')).toBe(
      '/media/music/1/cover?w=24&q=30'
    )
  })

  it('keeps the other query params', () => {
    expect(toLqipUrl('/media/anime/1/poster?source=anilist&w=400')).toBe(
      '/media/anime/1/poster?source=anilist&w=24&q=30'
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
