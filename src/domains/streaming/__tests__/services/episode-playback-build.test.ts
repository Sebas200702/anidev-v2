/**
 * Unit tests for building a cached playback entry from a scraper resolve.
 *
 * @module domains/streaming/__tests__/services/episode-playback-build
 */
import { describe, expect, it } from 'vitest'
import { buildEpisodePlayback } from '@streaming/services/episode-playback'

const target = { malId: 100, episodeNumber: 3, episodeId: 9 }

const source = (provider: string, audio: 'sub' | 'dub', priority: number) => ({
  provider,
  serverName: null,
  audio,
  format: 'hls',
  quality: null,
  src: `sealed-${provider}-${audio}`,
  headers: null,
  priority,
  audioLanguage: null,
  hardsubLanguage: null,
})

describe('buildEpisodePlayback', () => {
  it('assigns refs, copies the coordinates and orders by priority', () => {
    const playback = buildEpisodePlayback(
      target,
      {
        sources: [source('bee', 'sub', 20), source('sun', 'dub', 10)],
        subtitles: [{ language: 'es', src: 'https://s.example.com/a.vtt' }],
        complete: true,
      },
      5_000
    )
    expect(playback).toMatchObject({
      episodeId: 9,
      malId: 100,
      episodeNumber: 3,
      complete: true,
      storedAt: 5_000,
    })
    expect(playback.sources.map((s) => s.ref)).toEqual([
      '9.sun.dub',
      '9.bee.sub',
    ])
    expect(playback.subtitles).toHaveLength(1)
  })

  it('skips sources whose provider cannot be addressed in a URL', () => {
    const playback = buildEpisodePlayback(
      target,
      {
        sources: [source('bad/provider', 'sub', 1), source('sun', 'sub', 2)],
        subtitles: [],
        complete: false,
      },
      1
    )
    expect(playback.sources.map((s) => s.ref)).toEqual(['9.sun.sub'])
    expect(playback.complete).toBe(false)
  })

  it('keeps the first source when two share provider and audio', () => {
    const playback = buildEpisodePlayback(
      target,
      {
        sources: [source('sun', 'sub', 5), source('sun', 'sub', 1)],
        subtitles: [],
        complete: true,
      },
      1
    )
    expect(playback.sources).toHaveLength(1)
    expect(playback.sources[0]?.priority).toBe(1)
  })
})

describe('buildEpisodePlayback thumbnails', () => {
  it('carries the storyboard reference into the cached source', () => {
    const thumbnails = {
      url: 'https://subst.krussdomi.com/x/preview.vtt',
      headers: { Referer: 'https://krussdomi.com/' },
    }
    const playback = buildEpisodePlayback(
      target,
      {
        sources: [{ ...source('hop', 'sub', 1), thumbnails }],
        subtitles: [],
        complete: true,
      },
      1
    )
    expect(playback.sources[0]?.thumbnails).toEqual(thumbnails)
  })
})

describe('buildEpisodePlayback skip times', () => {
  it('carries the segments only on the source that has them', () => {
    const skipTimes = [
      { kind: 'Ending' as const, startSeconds: 1300, endSeconds: 1390 },
    ]
    const playback = buildEpisodePlayback(
      target,
      {
        sources: [
          { ...source('hop', 'sub', 1), skipTimes },
          source('hop', 'dub', 2),
        ],
        subtitles: [],
        complete: true,
      },
      1
    )
    expect(playback.sources.map((s) => s.skipTimes)).toEqual([
      skipTimes,
      undefined,
    ])
  })
})
