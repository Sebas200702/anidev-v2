/**
 * What the TV shows: the load request carries typed metadata (S7).
 *
 * @module domains/player/__tests__/cast/google-metadata
 */
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import { buildReceiverMedia } from '@player/cast/receiver'
import type { CastMetadata, CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import { fakeSdk } from './google-sdk'

const hooks = () => ({
  onAvailability: vi.fn(),
  onConnecting: vi.fn(),
  onConnected: vi.fn(),
  onDisconnected: vi.fn(),
})

const loadedMetadata = async (patch: Partial<CastTarget>) => {
  const sdk = fakeSdk()
  await createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => 'https://anidev.app',
    isSupported: () => true,
  }).start(
    {
      url: '/api/stream/1/2/abc',
      format: 'hls',
      title: 'Title',
      position: 0,
      ...patch,
    },
    hooks()
  )
  const request = sdk.loadMedia.mock.calls[0]?.[0] as {
    media: { metadata: Record<string, unknown> }
  }
  return request.media.metadata
}

const images = (metadata: Record<string, unknown>) =>
  (metadata.images as { url: string }[] | undefined)?.map(({ url }) => url)

describe('Google Cast load request metadata', () => {
  it('describes an episode as a TV show with the poster first', async () => {
    const metadata = await loadedMetadata({
      metadata: {
        kind: 'episode',
        seriesTitle: 'Frieren',
        episode: 4,
        episodeTitle: 'The Hero Statue',
        images: ['/media/poster.jpg', 'https://cdn.example.org/thumb.jpg'],
      },
    })
    expect(metadata.constructor.name).toBe('TvShow')
    expect(metadata).toMatchObject({
      seriesTitle: 'Frieren',
      episode: 4,
      title: 'The Hero Statue',
    })
    expect(images(metadata)).toEqual([
      'https://anidev.app/media/poster.jpg',
      'https://cdn.example.org/thumb.jpg',
    ])
  })

  it('describes a song as a music track with artist and anime', async () => {
    const metadata = await loadedMetadata({
      metadata: {
        kind: 'music',
        title: 'Yuusha',
        artist: 'YOASOBI',
        album: 'Frieren',
        images: ['/media/cover.jpg'],
      },
    })
    expect(metadata.constructor.name).toBe('MusicTrack')
    expect(metadata).toMatchObject({
      title: 'Yuusha',
      artist: 'YOASOBI',
      albumName: 'Frieren',
    })
    expect(images(metadata)).toEqual(['https://anidev.app/media/cover.jpg'])
  })

  it('describes a manga page as generic media with chapter and cover', async () => {
    const metadata = await loadedMetadata({
      metadata: {
        kind: 'manga',
        title: 'Berserk',
        subtitle: 'Chapter 1 · Page 2 / 8',
        images: ['/media/manga/cover.jpg'],
      },
    })
    expect(metadata.constructor.name).toBe('Plain')
    expect(metadata).toMatchObject({
      title: 'Berserk',
      subtitle: 'Chapter 1 · Page 2 / 8',
    })
    expect(images(metadata)).toEqual([
      'https://anidev.app/media/manga/cover.jpg',
    ])
  })

  it('sets no images, and no broken URL, without artwork', async () => {
    const kinds: CastMetadata[] = [
      { kind: 'episode', seriesTitle: 'Frieren', images: [] },
      { kind: 'music', title: 'Yuusha', images: [] },
      { kind: 'manga', title: 'Berserk', images: [] },
    ]
    for (const metadata of kinds)
      expect((await loadedMetadata({ metadata })).images).toBeUndefined()
  })

  it('keeps the generic title, subtitle and artwork without metadata', async () => {
    const metadata = await loadedMetadata({
      title: 'Episode 2',
      subtitle: 'Frieren',
      artworkUrl: '/media/p.jpg',
    })
    expect(metadata).toMatchObject({ title: 'Episode 2', subtitle: 'Frieren' })
    expect(images(metadata)).toEqual(['https://anidev.app/media/p.jpg'])
  })
})

describe('buildReceiverMedia metadata', () => {
  it('makes metadata image URLs absolute and omits it when unset', () => {
    const base: CastTarget = {
      url: '/api/stream/1/2/abc',
      format: 'hls',
      title: 'T',
      position: 0,
    }
    const media = buildReceiverMedia(
      {
        ...base,
        metadata: { kind: 'music', title: 'T', images: ['/media/c.jpg'] },
      },
      'https://anidev.app'
    )
    expect(media?.metadata?.images).toEqual(['https://anidev.app/media/c.jpg'])
    expect(buildReceiverMedia(base, 'https://anidev.app')).not.toHaveProperty(
      'metadata'
    )
  })
})
