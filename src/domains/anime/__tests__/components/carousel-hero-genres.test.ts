/**
 * Tests for {@link pickHeroGenres}.
 *
 * @module domains/anime/__tests__/components/carousel-hero-genres
 */
import { pickHeroGenres } from '@anime/components/anime-carousel/carousel-item/hero-genres'
import { describe, expect, it } from 'vitest'

describe('pickHeroGenres', () => {
  it('keeps only the first four of seven genres, in order', () => {
    const genres = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

    expect(pickHeroGenres(genres)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('keeps a short list as it is', () => {
    expect(pickHeroGenres(['a', 'b'])).toEqual(['a', 'b'])
  })

  it('has no tags without a genre list', () => {
    expect(pickHeroGenres(undefined)).toEqual([])
  })
})
