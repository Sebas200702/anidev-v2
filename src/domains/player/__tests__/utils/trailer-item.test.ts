import {
  buildYouTubeWatchUrl,
  createTrailerItem,
  getTrailerLinkFeedback,
  getTrailerPoster,
  isTrailerConnected,
} from '@player/utils/trailer-item'
import { describe, expect, it } from 'vitest'

describe('createTrailerItem', () => {
  it('builds a queue item that never stores a URL', () => {
    const item = createTrailerItem({
      youtubeId: 'tR8YH0G67Rk',
      title: 'Frieren · Trailer',
      subtitle: 'Sousou no Frieren',
      artworkUrl: '/media/anime/52991/banner.jpg',
      startSeconds: 15,
    })
    expect(item).toMatchObject({
      kind: 'trailer',
      resourceId: 'trailer:tR8YH0G67Rk',
      title: 'Frieren · Trailer',
      payload: { youtubeId: 'tR8YH0G67Rk', startSeconds: 15 },
      transition: { crossfadeSeconds: 0, autoAdvance: true },
    })
    expect(item.uid).toBeTruthy()
    expect(JSON.stringify(item)).not.toContain('http')
  })
})

describe('getTrailerLinkFeedback', () => {
  it('is empty for blank input and invalid for other sites', () => {
    expect(getTrailerLinkFeedback('  ').status).toBe('empty')
    expect(getTrailerLinkFeedback('https://vimeo.com/123456').status).toBe(
      'invalid'
    )
  })

  it('reports the start time, Shorts and lists of a valid link', () => {
    expect(getTrailerLinkFeedback('https://youtu.be/tR8YH0G67Rk?t=15')).toEqual(
      {
        status: 'valid',
        ref: { id: 'tR8YH0G67Rk', startSeconds: 15, isShort: false },
        isList: false,
      }
    )
    expect(
      getTrailerLinkFeedback('https://www.youtube.com/shorts/aB3xY9kLm2Q')
    ).toMatchObject({ status: 'valid', ref: { isShort: true } })
    expect(
      getTrailerLinkFeedback(
        'https://www.youtube.com/watch?v=tR8YH0G67Rk&list=PL123'
      )
    ).toMatchObject({ status: 'valid', isList: true })
  })
})

describe('getTrailerPoster', () => {
  const item = createTrailerItem({ youtubeId: 'tR8YH0G67Rk', title: 't' })

  it('uses our artwork, never YouTube, before the first play', () => {
    const own = { ...item, artworkUrl: '/media/a.jpg' }
    expect(getTrailerPoster(own, false)).toBe('/media/a.jpg')
    expect(getTrailerPoster(item, false)).toBeUndefined()
  })

  it('falls back to the YouTube thumbnail only once connected', () => {
    expect(getTrailerPoster(item, true)).toBe(
      'https://i.ytimg.com/vi/tR8YH0G67Rk/maxresdefault.jpg'
    )
  })
})

describe('isTrailerConnected', () => {
  it('is false until the first play opens the embed', () => {
    expect(isTrailerConnected('idle', 0)).toBe(false)
    expect(isTrailerConnected('paused', 0)).toBe(false)
    expect(isTrailerConnected('loading', 0)).toBe(true)
    expect(isTrailerConnected('paused', 12)).toBe(true)
  })
})

describe('buildYouTubeWatchUrl', () => {
  it('links to the watch page with the start time', () => {
    expect(buildYouTubeWatchUrl('tR8YH0G67Rk', 0)).toBe(
      'https://www.youtube.com/watch?v=tR8YH0G67Rk'
    )
    expect(buildYouTubeWatchUrl('tR8YH0G67Rk', 48.6)).toBe(
      'https://www.youtube.com/watch?v=tR8YH0G67Rk&t=48s'
    )
  })
})
