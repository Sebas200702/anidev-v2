/**
 * Tests for the cast target of the episode engine.
 *
 * @module domains/player/__tests__/engines/episode/cast-target
 */
import { castTargetOf } from '@player/engines/episode/cast-target'
import type { EpisodeContext } from '@player/engines/episode/context'
import { describe, expect, it } from 'vitest'

const video = { currentTime: 61 } as HTMLVideoElement

describe('castTargetOf', () => {
  it('has no target before a source is open', () => {
    expect(castTargetOf({ video } as EpisodeContext)).toBeUndefined()
  })

  it('describes the source playing now and the current position', () => {
    const target = castTargetOf({
      video,
      item: { title: 'Episodio 4', subtitle: 'Frieren', artworkUrl: '/a.jpg' },
      playing: { url: '/api/stream/9/1/abc', format: 'hls' },
    } as unknown as EpisodeContext)
    expect(target).toEqual({
      element: video,
      url: '/api/stream/9/1/abc',
      format: 'hls',
      title: 'Episodio 4',
      subtitle: 'Frieren',
      artworkUrl: '/a.jpg',
      position: 61,
    })
  })
})
