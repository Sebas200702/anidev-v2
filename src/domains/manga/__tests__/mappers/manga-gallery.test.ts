/**
 * Gallery rows to `/media` URLs.
 *
 * @module domains/manga/__tests__/mappers/manga-gallery
 */
import { describe, expect, it } from 'vitest'
import { mapMangaGallery } from '@manga/mappers/manga-gallery'

describe('mapMangaGallery', () => {
  it('keeps what /media can serve: whole volumes from 1 up', () => {
    expect(
      mapMangaGallery(7, {
        volumes: ['0.00', '1.00', '1.50', '2.00'],
        hasBanner: true,
      })
    ).toEqual({
      covers: [
        { volume: 1, url: '/media/manga/7/volume/1' },
        { volume: 2, url: '/media/manga/7/volume/2' },
      ],
      bannerUrl: '/media/manga/7/banner',
    })
  })

  it('has no banner when none is stored', () => {
    expect(mapMangaGallery(7, { volumes: [], hasBanner: false })).toEqual({
      covers: [],
    })
  })
})
