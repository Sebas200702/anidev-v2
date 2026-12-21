import { describe, expect, it } from 'vitest'
import { resolveSocialMeta } from '@utils/social-meta'

const base = {
  baseUrl: 'https://anidev.app',
  defaultImage: 'https://anidev.app/og-image.png',
  title: 'T',
}

describe('resolveSocialMeta', () => {
  it('makes a relative og card absolute with 1200x630 and summary_large_image', () => {
    expect(resolveSocialMeta({ ...base, imageUrl: '/og/anime/1.png' })).toEqual(
      {
        image: 'https://anidev.app/og/anime/1.png',
        imageAlt: 'T',
        imageWidth: 1200,
        imageHeight: 630,
        ogType: 'website',
        twitterCard: 'summary_large_image',
        siteName: 'AniDev',
      }
    )
  })

  it('makes other relative images absolute without dimensions', () => {
    const meta = resolveSocialMeta({ ...base, imageUrl: '/media/x.webp' })
    expect(meta.image).toBe('https://anidev.app/media/x.webp')
    expect(meta.imageWidth).toBeUndefined()
    expect(meta.imageHeight).toBeUndefined()
  })

  it('keeps absolute images', () => {
    expect(
      resolveSocialMeta({ ...base, imageUrl: 'https://cdn.test/a.png' }).image
    ).toBe('https://cdn.test/a.png')
  })

  it('falls back to the default card when empty', () => {
    expect(resolveSocialMeta({ ...base, imageUrl: '' }).image).toBe(
      base.defaultImage
    )
  })

  it('honours ogType and imageAlt', () => {
    const meta = resolveSocialMeta({
      ...base,
      imageUrl: '/og/manga/2.png',
      ogType: 'book',
      imageAlt: 'Berserk',
    })
    expect(meta.ogType).toBe('book')
    expect(meta.imageAlt).toBe('Berserk')
  })
})
