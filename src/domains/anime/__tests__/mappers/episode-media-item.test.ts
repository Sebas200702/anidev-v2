import { mapEpisodeToMediaItem } from '@anime/mappers/episode-media-item'
import { describe, expect, it } from 'vitest'

const input = {
  malId: 52991,
  animeTitle: 'Sousou no Frieren',
  episode: { id: 9001, number: 3, title: 'Un viaje', imageUrl: '/e.jpg' },
}

describe('mapEpisodeToMediaItem', () => {
  it('references the episode without carrying any stream URL', () => {
    const item = mapEpisodeToMediaItem(input)
    expect(item).toMatchObject({
      kind: 'episode',
      resourceId: 'episode:52991:3',
      uid: 'episode:52991:3',
      title: 'Un viaje',
      subtitle: 'Sousou no Frieren',
      artworkUrl: '/e.jpg',
      payload: { malId: 52991, episodeId: '9001', number: 3 },
    })
    expect(item.transition.autoAdvance).toBe(false)
    expect(JSON.stringify(item)).not.toContain('/api/stream')
  })

  it('falls back to a numbered title and no artwork', () => {
    const item = mapEpisodeToMediaItem({
      ...input,
      episode: { ...input.episode, title: '', imageUrl: '' },
    })
    expect(item.title).toBe('Episodio 3')
    expect(item.artworkUrl).toBeUndefined()
  })

  it('carries the anime poster for cast metadata', () => {
    const item = mapEpisodeToMediaItem({ ...input, posterUrl: '/p.jpg' })
    expect(item.payload.posterUrl).toBe('/p.jpg')
  })

  it('omits the poster when the anime has none', () => {
    expect(mapEpisodeToMediaItem(input).payload.posterUrl).toBeUndefined()
    expect(
      mapEpisodeToMediaItem({ ...input, posterUrl: '' }).payload.posterUrl
    ).toBeUndefined()
  })
})
