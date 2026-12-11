/**
 * Unit tests for the media placeholder lookups.
 *
 * @module shared/__tests__/utils/media-placeholder
 */
import { describe, expect, it } from 'vitest'
import {
  getMediaPlaceholderSlotTier,
  getMediaPlaceholderUrl,
  isMediaPlaceholderUrl,
  toMediaPlaceholderTierUrl,
  toMediaPlaceholderUrl,
} from '@utils/media-placeholder'

describe('media placeholder', () => {
  it('derives the placeholder from a /media URL entity and type', () => {
    expect(
      getMediaPlaceholderUrl('/media/anime/1/banner/default/1?source=anilist')
    ).toBe('/placeholders/anime-banner.svg')
    expect(getMediaPlaceholderUrl('/media/character/9/image?w=24')).toBe(
      '/placeholders/character-portrait.svg'
    )
    expect(
      getMediaPlaceholderUrl('https://cdn.example.com/a.jpg')
    ).toBeUndefined()
  })

  it('serves the small tier under 160px', () => {
    expect(toMediaPlaceholderUrl('music-cover', 96)).toBe(
      '/placeholders/music-cover-small.svg'
    )
    expect(toMediaPlaceholderUrl('music-cover', 320)).toBe(
      '/placeholders/music-cover.svg'
    )
  })

  it('names the tier instead of a flag', () => {
    expect(toMediaPlaceholderTierUrl('staff-photo', 'card')).toBe(
      '/placeholders/staff-photo.svg'
    )
    expect(toMediaPlaceholderTierUrl('staff-photo', 'small')).toBe(
      '/placeholders/staff-photo-small.svg'
    )
    expect(getMediaPlaceholderUrl('/media/character/9/image', 'small')).toBe(
      '/placeholders/character-portrait-small.svg'
    )
  })

  it('picks the small tier for slots under 80px', () => {
    expect(getMediaPlaceholderSlotTier(48)).toBe('small')
    expect(getMediaPlaceholderSlotTier(80)).toBe('card')
    expect(getMediaPlaceholderSlotTier()).toBe('card')
  })

  it('accepts only placeholder files, never other paths', () => {
    expect(isMediaPlaceholderUrl('/placeholders/staff-photo.svg')).toBe(true)
    expect(isMediaPlaceholderUrl('/placeholders/../.env')).toBe(false)
  })
})
