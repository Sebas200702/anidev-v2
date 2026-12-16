/**
 * Larger artwork for big surfaces: a `/media` image asked at a given width.
 *
 * @module domains/player/__tests__/utils/artwork-width
 */
import { withArtworkWidth } from '@player/utils/artwork-width'
import { describe, expect, it } from 'vitest'

describe('withArtworkWidth', () => {
  it('sets the width of a /media image and keeps its other params', () => {
    expect(withArtworkWidth('/media/music/5279/cover?w=160', 640)).toBe(
      '/media/music/5279/cover?w=640'
    )
    expect(withArtworkWidth('/media/anime/1/poster?w=64&q=1', 640)).toBe(
      '/media/anime/1/poster?w=640&q=1'
    )
    expect(withArtworkWidth('/media/music/1/cover', 640)).toBe(
      '/media/music/1/cover?w=640'
    )
  })

  it('leaves other URLs alone', () => {
    expect(withArtworkWidth('https://cdn.test/a.jpg', 640)).toBe(
      'https://cdn.test/a.jpg'
    )
    expect(withArtworkWidth(undefined, 640)).toBeUndefined()
  })
})
