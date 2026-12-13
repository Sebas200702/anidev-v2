/**
 * Component and state reducer tests for the EpisodePlayer React island.
 *
 * @module domains/anime/__tests__/components/episode-player/episode-player
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  createInitialPlayerState,
  EpisodePlayer,
  episodePlayerReducer,
} from '@anime/components/episode-player/EpisodePlayer'
import type {
  EpisodePlaybackSource,
  EpisodePlayerProps,
  EpisodeSubtitleTrack,
} from '@anime/components/episode-player/types'

const subPrimary: EpisodePlaybackSource = {
  id: '1.sun.sub',
  provider: 'sun',
  serverName: 'Kiwi',
  format: 'hls',
  quality: '1080p',
  priority: 10,
  url: '/api/stream/1/9999999999/aaa',
}

const subBackup: EpisodePlaybackSource = {
  id: '2.bee.sub',
  provider: 'bee',
  serverName: null,
  format: 'hls',
  quality: '720p',
  priority: 20,
  url: '/api/stream/2/9999999999/bbb',
}

const dubPrimary: EpisodePlaybackSource = {
  id: '3.hop.dub',
  provider: 'hop',
  serverName: 'Cloud',
  format: 'hls',
  quality: '1080p',
  priority: 10,
  url: '/api/stream/3/9999999999/ccc',
}

const subtitles: EpisodeSubtitleTrack[] = [
  { id: 10, language: 'English', url: '/api/stream/sub/10/en.vtt' },
  { id: 11, language: 'Spanish', url: '/api/stream/sub/11/es.vtt' },
]

const baseProps: EpisodePlayerProps = {
  malId: 16498,
  episodeId: 42,
  episodeNumber: 1,
  episodeTitle: 'To You, in 2000 Years',
  poster: 'https://cdn.example.com/ep1.jpg',
  sources: {
    sub: [subBackup, subPrimary],
    dub: [dubPrimary],
  },
  subtitles,
  initialTime: 30,
}

describe('EpisodePlayer rendering', () => {
  it('renders empty state when no playable sources exist', () => {
    const html = renderToStaticMarkup(
      createElement(EpisodePlayer, {
        ...baseProps,
        sources: { sub: [], dub: [] },
      })
    )

    expect(html).toContain('<output')
    expect(html).toContain('No playable video sources are available')
    expect(html).not.toContain('<video')
  })

  it('renders video element, poster, accessible controls, subtitle tracks, and priority-sorted servers', () => {
    const html = renderToStaticMarkup(createElement(EpisodePlayer, baseProps))

    expect(html).toContain('<video')
    expect(html).toContain('poster="https://cdn.example.com/ep1.jpg"')
    expect(html).toContain('aria-label="Episode 1: To You, in 2000 Years"')

    // Subtitle <track> elements
    expect(html).toContain('kind="subtitles"')
    expect(html).toContain('src="/api/stream/sub/10/en.vtt"')
    expect(html).toContain('srcLang="English"')
    expect(html).toContain('label="English"')
    expect(html).toContain('src="/api/stream/sub/11/es.vtt"')

    // Audio selector renders both Sub and Dub
    expect(html).toContain('aria-label="Audio track"')
    expect(html).toContain('>Sub<')
    expect(html).toContain('>Dub<')

    // Server selector renders Kiwi (1080p) before bee (720p) due to priority sort
    expect(html).toContain('aria-label="Video server"')
    expect(html.indexOf('Kiwi (1080p)')).toBeLessThan(
      html.indexOf('bee (720p)')
    )

    // Quality selector has Auto option
    expect(html).toContain('aria-label="Video quality"')
    expect(html).toContain('>Auto<')

    // Subtitle selector has Off + languages
    expect(html).toContain('aria-label="Subtitles"')
    expect(html).toContain('>Off<')
  })

  it('renders only available audio groups (dub-only hides Sub button)', () => {
    const html = renderToStaticMarkup(
      createElement(EpisodePlayer, {
        ...baseProps,
        sources: { sub: [], dub: [dubPrimary] },
      })
    )

    expect(html).not.toContain('>Sub<')
    expect(html).toContain('>Dub<')
    expect(html).toContain('Cloud (1080p)')
  })
})

describe('episodePlayerReducer', () => {
  it('switches between sub and dub, resetting server index and quality', () => {
    const initial = createInitialPlayerState(baseProps.sources)
    expect(initial.audio).toBe('sub')
    expect(initial.sourceIndex).toBe(0)

    const withQuality = episodePlayerReducer(initial, {
      type: 'SET_QUALITY',
      levelIndex: 1,
    })
    expect(withQuality.selectedQuality).toBe(1)

    const switchedToDub = episodePlayerReducer(withQuality, {
      type: 'SELECT_AUDIO',
      audio: 'dub',
    })
    expect(switchedToDub.audio).toBe('dub')
    expect(switchedToDub.sourceIndex).toBe(0)
    expect(switchedToDub.selectedQuality).toBe(-1)
    expect(switchedToDub.qualityLevels).toEqual([])
  })

  it('switches server index and resets quality to Auto', () => {
    const initial = createInitialPlayerState(baseProps.sources)
    const next = episodePlayerReducer(initial, {
      type: 'SELECT_SOURCE',
      sourceIndex: 1,
    })

    expect(next.sourceIndex).toBe(1)
    expect(next.selectedQuality).toBe(-1)
    expect(next.errorMessage).toBeNull()
  })

  it('automatically falls back to the next server on fatal error, then enters error state when exhausted', () => {
    const initial = createInitialPlayerState(baseProps.sources)

    // First fatal error on sub[0] -> falls back to sub[1]
    const fallbackState = episodePlayerReducer(initial, {
      type: 'FATAL_ERROR',
      activeGroupCount: 2,
      message: 'Network error',
    })
    expect(fallbackState.sourceIndex).toBe(1)
    expect(fallbackState.status).toBe('loading')
    expect(fallbackState.errorMessage).toBeNull()

    // Second fatal error on sub[1] -> no more servers -> error state
    const errorState = episodePlayerReducer(fallbackState, {
      type: 'FATAL_ERROR',
      activeGroupCount: 2,
      message: 'Network error',
    })
    expect(errorState.sourceIndex).toBe(1)
    expect(errorState.status).toBe('error')
    expect(errorState.errorMessage).toBe('Network error')
  })

  it('updates quality levels and subtitle selection', () => {
    const initial = createInitialPlayerState(baseProps.sources)
    const withLevels = episodePlayerReducer(initial, {
      type: 'SET_LEVELS',
      levels: [{ levelIndex: 0, height: 1080, label: '1080p' }],
    })
    expect(withLevels.qualityLevels).toHaveLength(1)

    const withSub = episodePlayerReducer(withLevels, {
      type: 'SELECT_SUBTITLE',
      subtitleId: 10,
    })
    expect(withSub.selectedSubtitleId).toBe(10)
  })
})
