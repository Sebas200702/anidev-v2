/**
 * Unit tests for {@link isProviderPlaceholderUrl}.
 *
 * @module domains/media/__tests__/utils/provider-placeholder
 */
import { describe, expect, it } from 'vitest'
import { isProviderPlaceholderUrl } from '@media/utils/provider-placeholder'

describe('isProviderPlaceholderUrl', () => {
  it('flags MAL and AniList "no image" art', () => {
    expect(
      isProviderPlaceholderUrl(
        'https://cdn.myanimelist.net/images/questionmark_23.gif?s=f7dcbc4a'
      )
    ).toBe(true)
    expect(
      isProviderPlaceholderUrl(
        'https://myanimelist.net/img/common/pwa/launcher-icon-4x.png/apple-touch-icon-256.png'
      )
    ).toBe(true)
    expect(
      isProviderPlaceholderUrl(
        'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/default.jpg'
      )
    ).toBe(true)
  })

  it('keeps real art and other hosts', () => {
    expect(
      isProviderPlaceholderUrl(
        'https://cdn.myanimelist.net/images/characters/9/1.jpg'
      )
    ).toBe(false)
    expect(isProviderPlaceholderUrl('https://example.com/default.jpg')).toBe(
      false
    )
    expect(isProviderPlaceholderUrl('/placeholder.webp')).toBe(false)
  })
})
