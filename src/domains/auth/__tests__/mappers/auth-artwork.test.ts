/**
 * Tests for the auth-artwork mapper.
 *
 * @module domains/auth/__tests__/mappers/auth-artwork
 */
import type { CarouselItem } from '@anime/types'
import { mapAuthArtwork } from '@auth/mappers/auth-artwork'
import { describe, expect, it } from 'vitest'

const slide = (over: Partial<CarouselItem> = {}): CarouselItem => ({
  malId: 16498,
  title: 'Shingeki no Kyojin',
  titleEnglish: 'Attack on Titan',
  titleJapanese: '進撃の巨人',
  clearLogo: '/media/anime/16498/clearlogo/default/1',
  bannerImage: '/media/anime/16498/banner/large/1',
  description: 'Humanity behind walls.',
  genres: [],
  score: 8.55,
  year: 2013,
  season: 'spring',
  ...over,
})

describe('mapAuthArtwork', () => {
  it('forwards localized titles alongside artwork metadata', () => {
    const artwork = mapAuthArtwork(slide())

    expect(artwork).toMatchObject({
      title: 'Shingeki no Kyojin',
      titleEnglish: 'Attack on Titan',
      titleJapanese: '進撃の巨人',
      href: '/anime/16498/shingeki-no-kyojin',
      bannerUrl: '/media/anime/16498/banner/large/1',
      score: '8.55',
      season: 'Spring 2013',
    })
  })

  it('normalizes missing or empty localized titles to null', () => {
    const artwork = mapAuthArtwork(
      slide({ titleEnglish: '', titleJapanese: undefined })
    )

    expect(artwork.titleEnglish).toBeNull()
    expect(artwork.titleJapanese).toBeNull()
  })
})
