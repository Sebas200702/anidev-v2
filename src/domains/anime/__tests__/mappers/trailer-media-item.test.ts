import { mapAnimeTrailerToMediaItem } from '@anime/mappers/trailer-media-item'
import { describe, expect, it } from 'vitest'

const input = {
  animeTitle: 'Sousou no Frieren',
  artworkUrl: '/media/anime/52991/banner.jpg',
}

describe('mapAnimeTrailerToMediaItem', () => {
  it('builds a trailer item from the catalog YouTube id', () => {
    const item = mapAnimeTrailerToMediaItem({
      ...input,
      youtubeId: 'tR8YH0G67Rk',
    })
    expect(item).toMatchObject({
      kind: 'trailer',
      resourceId: 'trailer:tR8YH0G67Rk',
      uid: 'trailer:tR8YH0G67Rk',
      title: 'Sousou no Frieren · Trailer',
      artworkUrl: '/media/anime/52991/banner.jpg',
      payload: { youtubeId: 'tR8YH0G67Rk' },
    })
  })

  it('does not repeat the anime title in the caption', () => {
    const item = mapAnimeTrailerToMediaItem({
      ...input,
      youtubeId: 'tR8YH0G67Rk',
    })
    expect(item?.subtitle).toBeUndefined()
    const caption = [item?.title, item?.subtitle].filter(Boolean).join(' — ')
    expect(caption).toBe('Sousou no Frieren · Trailer')
  })

  it('accepts a link as well and never stores a thumbnail URL', () => {
    const item = mapAnimeTrailerToMediaItem({
      animeTitle: 'Frieren',
      youtubeId: 'https://youtu.be/aB3xY9kLm2Q?t=15',
    })
    expect(item?.payload).toEqual({
      youtubeId: 'aB3xY9kLm2Q',
      startSeconds: 15,
    })
    expect(item?.artworkUrl).toBeUndefined()
    expect(JSON.stringify(item)).not.toContain('ytimg')
  })

  it('returns undefined without a playable trailer', () => {
    expect(
      mapAnimeTrailerToMediaItem({ ...input, youtubeId: null })
    ).toBeUndefined()
    expect(
      mapAnimeTrailerToMediaItem({ ...input, youtubeId: 'not a link' })
    ).toBeUndefined()
    expect(mapAnimeTrailerToMediaItem(input)).toBeUndefined()
  })
})
