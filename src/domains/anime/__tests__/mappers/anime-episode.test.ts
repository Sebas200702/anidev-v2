/**
 * Unit tests for the anime episode mappers.
 *
 * @module domains/anime/__tests__/mappers/anime-episode
 * @remarks
 * List items drop `animeId` and `synopsis`; the detail keeps the synopsis. Source text fields
 * (`duration`, `aired`) pass through unparsed. Every payload carries the `/media` thumbnail URL
 * (keyed by `episode.id`) and its alt text. {@link buildMediaUrl} is mocked.
 */
import { describe, expect, it, vi } from 'vitest'

const { buildMediaUrl } = vi.hoisted(() => ({
  buildMediaUrl: vi.fn(
    ({ entity, entity_id, type }: Record<string, unknown>) =>
      `/media/${entity}/${entity_id}/${type}`
  ),
}))
vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl }))

import {
  mapAnimeEpisodeDetail,
  mapAnimeEpisodeItems,
} from '@anime/mappers/anime-episode'
import type { EpisodeDB } from '@anime/types'

const row = (overrides: Partial<EpisodeDB> = {}): EpisodeDB => ({
  id: 10,
  animeId: 1,
  number: 1,
  title: 'Asteroid Blues',
  synopsis: 'Spike and Jet head to Tijuana.',
  duration: '25 min',
  aired: '1998-10-23',
  ...overrides,
})

describe('mapAnimeEpisodeItems', () => {
  it('maps rows to list items without synopsis or animeId', () => {
    expect(mapAnimeEpisodeItems([row()])).toEqual([
      {
        id: 10,
        number: 1,
        title: 'Asteroid Blues',
        duration: '25 min',
        aired: '1998-10-23',
        imageUrl: '/media/episode/10/thumbnail',
        altImageText: 'Image for Episode 1: Asteroid Blues',
        release: null,
      },
    ])
  })

  it('keeps row order and nullable fields', () => {
    const items = mapAnimeEpisodeItems([
      row({ id: 1, number: 1 }),
      row({ id: 2, number: 2, duration: null, aired: null }),
    ])
    expect(items.map((item) => item.number)).toEqual([1, 2])
    expect(items[1]).toMatchObject({ duration: null, aired: null })
  })
})

describe('mapAnimeEpisodeDetail', () => {
  it('keeps the synopsis, drops animeId, and defaults playback to empty', () => {
    const detail = mapAnimeEpisodeDetail(row())
    expect(detail.synopsis).toBe('Spike and Jet head to Tijuana.')
    expect(detail).not.toHaveProperty('animeId')
    expect(detail.imageUrl).toBe('/media/episode/10/thumbnail')
    expect(detail.altImageText).toBe('Image for Episode 1: Asteroid Blues')
    expect(detail.playback).toEqual({
      sub: [],
      dub: [],
      subtitles: [],
      languages: [],
    })
  })

  it('attaches provided playback payload when passed', () => {
    const playback = {
      sub: [
        {
          id: '42.sun.sub',
          provider: 'sun',
          serverName: null,
          format: 'hls',
          quality: '1080p',
          priority: 10,
          url: `/api/stream/42/1700086400/${'a'.repeat(64)}`,
          audioLanguage: 'ja',
          subtitleType: 'none' as const,
          hardsubLanguage: null,
          hasSubtitles: false,
        },
      ],
      dub: [],
      subtitles: [],
      languages: [],
    }
    const detail = mapAnimeEpisodeDetail(row(), undefined, playback)
    expect(detail.playback).toEqual(playback)
  })
})
