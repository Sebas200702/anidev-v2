/**
 * Tests for request-time artwork rotation.
 *
 * @module domains/anime/__tests__/utils/rotate-artwork
 */
import { describe, expect, it } from 'vitest'
import { rotateCarouselItem, rotateFeature } from '@anime/utils/rotate-artwork'
import type { AnimeFeature, CarouselItem } from '@anime/types'

const slide = {
  bannerImage: 'best',
  bannerPool: ['a', 'b', 'c'],
} as CarouselItem

describe('rotateCarouselItem', () => {
  it('draws the banner from the pool and drops the pool', () => {
    const rotated = rotateCarouselItem(slide, () => 0.5)
    expect(rotated.bannerImage).toBe('b')
    expect(rotated).not.toHaveProperty('bannerPool')
  })

  it('keeps the best banner when there is no pool', () => {
    const { bannerImage } = rotateCarouselItem(
      { bannerImage: 'best' } as CarouselItem,
      () => 0.9
    )
    expect(bannerImage).toBe('best')
  })
})

describe('rotateFeature', () => {
  it('draws banner and clear art independently', () => {
    const feature = {
      ...slide,
      clearArt: 'art',
      clearArtPool: ['x', 'y'],
    } as AnimeFeature
    const values = [0, 0.99]
    const rotated = rotateFeature(feature, () => values.shift() ?? 0)
    expect(rotated).toMatchObject({ bannerImage: 'a', clearArt: 'y' })
    expect(rotated).not.toHaveProperty('clearArtPool')
  })
})
