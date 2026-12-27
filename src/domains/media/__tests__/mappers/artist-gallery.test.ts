import { describe, expect, it } from 'vitest'
import { untag } from '@media/__tests__/support/untag'
import {
  mapArtistGallery,
  toArtistImageUrl,
} from '@media/mappers/artist-gallery'

const WIKI = 'https://upload.wikimedia.org'
const MAL = 'https://cdn.myanimelist.net/images/voiceactors'
const asset = (id: number, src: string, duplicateOf: number | null = null) => ({
  id,
  mediaType: 'poster',
  src,
  size: 'large',
  duplicateOf,
})

const own = [
  asset(4, 'https://i.animethemes.moe/a.jpg'),
  asset(2, `${WIKI}/b.jpg`),
  asset(3, `${WIKI}/b-again.jpg`, 2),
]
const staff = [asset(1, `${MAL}/1/1.jpg`), asset(2, `${WIKI}/b.jpg`)]

describe('mapArtistGallery', () => {
  it('lists the artist images, then the staff ones, without duplicates', () => {
    const items = mapArtistGallery(7, own, { malId: 70, assets: staff })

    expect(untag(items.map((i) => i.url))).toEqual([
      '/media/artist/7/poster/large/3?source=custom&r=2',
      '/media/artist/7/poster/large/1?source=custom&r=2',
      '/media/staff/70/poster/large/1?source=myanimelist&r=2',
    ])
    expect(new Set(items.map((i) => i.id)).size).toBe(3)
  })

  it('shows the staff images of an artist without its own, and vice versa', () => {
    expect(mapArtistGallery(7, [], { malId: 70, assets: staff })).toHaveLength(
      2
    )
    expect(mapArtistGallery(7, own, null)).toHaveLength(2)
    expect(mapArtistGallery(7, [], null)).toEqual([])
  })
})

describe('toArtistImageUrl', () => {
  it('is the preferred poster of the artist that is not a duplicate', () => {
    expect(
      untag(toArtistImageUrl(7, [asset(1, `${WIKI}/x.jpg`, 4), ...own]))
    ).toBe('/media/artist/7/poster/large/4?source=custom&r=2')
  })

  it('is null without a poster of its own', () => {
    expect(toArtistImageUrl(7, null)).toBeNull()
    expect(toArtistImageUrl(7, [])).toBeNull()
    expect(toArtistImageUrl(7, [{ ...own[0], mediaType: 'banner' }])).toBeNull()
  })
})
