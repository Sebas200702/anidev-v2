/**
 * Tests for the artwork rotation pool.
 *
 * @module domains/anime/__tests__/mappers/anime-artwork-pool
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-assets', () => ({
  detectMediaSource: (src: string) => src.split(':')[0],
}))

import { listArtworkCandidates } from '@anime/mappers/anime-carousel/artwork'
import type { MediaAsset } from '@media/types'

const min = { width: 1000, height: 500 }
const asset = (over: Partial<MediaAsset>): MediaAsset => ({
  id: 1,
  mediaType: 'background',
  src: 'thetvdb:/a.jpg',
  size: 'default',
  ...over,
})

describe('listArtworkCandidates', () => {
  it('drops only images measured under the floor', () => {
    const media = [
      asset({ id: 1, width: 1920, height: 1080 }),
      asset({ id: 2, width: 640, height: 360 }),
      asset({ id: 3, width: 1900, height: 400 }),
      asset({ id: 4 }),
    ]
    const ids = listArtworkCandidates(media, ['background'], min).map(
      ({ asset: { id } }) => id
    )
    expect(ids).toEqual([1, 4])
  })

  it('numbers each variant among its type, size and source siblings', () => {
    const media = [
      asset({ id: 1, src: 'anilist:/a.jpg' }),
      asset({ id: 2, src: 'thetvdb:/b.jpg' }),
      asset({ id: 3, src: 'thetvdb:/c.jpg' }),
    ]
    const indexes = listArtworkCandidates(media, ['background'], min).map(
      ({ index }) => index
    )
    expect(indexes).toEqual([1, 1, 2])
  })

  it('uses backgrounds with a printed title only when there is no clean one', () => {
    const titled = asset({ id: 1, language: 'eng' })
    const clean = asset({ id: 2, language: null })
    const list = (media: MediaAsset[]) =>
      listArtworkCandidates(media, ['background'], min).map(
        ({ asset: { id }, index }) => [id, index]
      )
    // Its slot still counts the titled sibling: the media route does.
    expect(list([titled, clean])).toEqual([[2, 2]])
    expect(list([titled])).toEqual([[1, 1]])
  })

  it('returns nothing when every variant is too small', () => {
    const media = [asset({ width: 300, height: 200 })]
    expect(listArtworkCandidates(media, ['background'], min)).toEqual([])
  })
})
