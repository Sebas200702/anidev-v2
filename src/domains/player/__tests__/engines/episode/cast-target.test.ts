/**
 * Tests for the cast target of the episode engine.
 *
 * @module domains/player/__tests__/engines/episode/cast-target
 */
import { castTargetOf } from '@player/engines/episode/cast-target'
import type { EpisodeContext } from '@player/engines/episode/context'
import {
  episodeSessionStore,
  patchSession,
  resetSession,
} from '@player/engines/episode/session'
import { afterEach, describe, expect, it } from 'vitest'

const video = { currentTime: 61 } as HTMLVideoElement

describe('castTargetOf', () => {
  it('has no target before a source is open', () => {
    expect(castTargetOf({ video } as EpisodeContext)).toBeUndefined()
  })

  it('describes the source playing now and the current position', () => {
    const target = castTargetOf({
      video,
      item: {
        title: 'Episode 4',
        subtitle: 'Frieren',
        artworkUrl: '/a.jpg',
        payload: { malId: 9, number: 4, posterUrl: '/poster.jpg' },
      },
      playing: { url: '/api/stream/9/1/abc', format: 'hls' },
    } as unknown as EpisodeContext)
    expect(target).toEqual({
      element: video,
      url: '/api/stream/9/1/abc',
      format: 'hls',
      title: 'Episode 4',
      subtitle: 'Frieren',
      artworkUrl: '/a.jpg',
      metadata: {
        kind: 'episode',
        seriesTitle: 'Frieren',
        episode: 4,
        episodeTitle: 'Episode 4',
        images: ['/poster.jpg', '/a.jpg'],
      },
      position: 61,
      tv: { malId: 9, number: 4 },
      watchTextTrack: expect.any(Function),
    })
  })

  it('sends no images when the episode has neither poster nor thumbnail', () => {
    const target = castTargetOf({
      video,
      item: { title: 'Episode 4', payload: { number: 4 } },
      playing: { url: '/api/stream/9/1/abc', format: 'hls' },
    } as unknown as EpisodeContext)
    expect(target?.metadata).toMatchObject({
      seriesTitle: 'Episode 4',
      images: [],
    })
  })

  describe('subtitles', () => {
    afterEach(() => resetSession())
    const ctx = {
      video,
      item: { title: 'Episode 4', payload: { number: 4 } },
      playing: { url: '/api/stream/9/1/abc', format: 'hls' },
    } as unknown as EpisodeContext
    const subtitles = [
      { src: '/vtt/es.vtt', srcLang: 'es', label: 'Espanol' },
      { src: '/vtt/en.vtt', srcLang: 'en', label: 'English' },
    ]

    it('lists the WebVTT tracks and the active language of the session', () => {
      patchSession({ subtitles, subtitleLanguage: 'en' })
      const target = castTargetOf(ctx)
      expect(target?.textTracks).toEqual([
        { url: '/vtt/es.vtt', language: 'es', label: 'Espanol' },
        { url: '/vtt/en.vtt', language: 'en', label: 'English' },
      ])
      expect(target?.activeTextLanguage).toBe('en')
    })

    it('has no active language when subtitles are off', () => {
      patchSession({ subtitles, subtitleLanguage: null, isSubtitleOff: true })
      expect(castTargetOf(ctx)?.activeTextLanguage).toBeUndefined()
    })

    it('tells the listener the language the viewer picks, until unsubscribed', () => {
      patchSession({ subtitles, subtitleLanguage: 'es' })
      const seen: Array<string | null> = []
      const stop = castTargetOf(ctx)?.watchTextTrack?.((language) =>
        seen.push(language)
      )
      patchSession({ subtitleLanguage: 'en' })
      patchSession({ subtitleLanguage: null, isSubtitleOff: true })
      stop?.()
      patchSession({ subtitleLanguage: 'es', isSubtitleOff: false })
      expect(seen).toEqual(['en', null])
      expect(episodeSessionStore.getState().subtitleLanguage).toBe('es')
    })

    it('offers no tracks yet for an episode without subtitles', () => {
      const target = castTargetOf(ctx)
      expect(target?.textTracks).toBeUndefined()
      expect(target?.activeTextLanguage).toBeUndefined()
    })

    it('tells the listener when the poll adds languages after the cast began', () => {
      const seen: Array<string | null> = []
      const stop = castTargetOf(ctx)?.watchTextTrack?.((language) =>
        seen.push(language)
      )
      patchSession({ subtitles: subtitles.slice(0, 1), subtitleLanguage: null })
      patchSession({ subtitles, subtitleLanguage: 'es' })
      patchSession({ subtitles: [...subtitles] })
      stop?.()
      expect(seen).toEqual([null, 'es'])
    })
  })
})
