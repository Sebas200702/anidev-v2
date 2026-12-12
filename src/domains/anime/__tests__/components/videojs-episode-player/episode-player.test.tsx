/**
 * Unit tests for Video.js EpisodePlayer media element selection by format.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/episode-player
 */
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@videojs/react', () => ({
  Container: ({
    children,
    ...props
  }: { children?: ReactNode } & Record<string, unknown>) =>
    createElement('div', { 'data-vjs-container': 'true', ...props }, children),
}))

vi.mock('@videojs/react/video', () => ({
  Video: ({
    children,
    ...props
  }: { children?: ReactNode } & Record<string, unknown>) =>
    createElement(
      'video',
      { 'data-media-engine': 'native', ...props },
      children
    ),
}))

vi.mock('@videojs/react/media/hlsjs-video', () => ({
  HlsJsVideo: ({
    children,
    ...props
  }: { children?: ReactNode } & Record<string, unknown>) =>
    createElement(
      'video',
      { 'data-media-engine': 'hlsjs', ...props },
      children
    ),
}))

vi.mock(
  '@anime/components/videojs-episode-player/episode-player-store',
  () => ({
    Player: ({ children }: { children?: ReactNode }) =>
      createElement('div', { 'data-vjs-player': 'true' }, children),
  })
)

vi.mock(
  '@anime/components/videojs-episode-player/episode-chapters-track',
  () => ({
    EpisodeChaptersTrack: () => null,
  })
)

vi.mock(
  '@anime/components/videojs-episode-player/episode-player-controls',
  () => ({
    EpisodePlayerControls: () => null,
  })
)

vi.mock('@anime/components/videojs-episode-player/skip-segment-button', () => ({
  SkipSegmentButton: () => null,
}))

vi.mock('@anime/components/videojs-episode-player/watch-progress-sync', () => ({
  WatchProgressSync: () => null,
}))

vi.mock('@anime/components/videojs-episode-player/subtitle-track-sync', () => ({
  SubtitleTrackSync: () => null,
}))

vi.mock(
  '@anime/components/videojs-episode-player/source-error-watcher',
  () => ({
    SourceErrorWatcher: () => null,
  })
)

import type { EpisodePlaybackSource } from '@anime/components/episode-player/types'
import { EpisodePlayer } from '@anime/components/videojs-episode-player/episode-player'
import { WatchEpisodePlayer } from '@anime/components/videojs-episode-player/watch-episode-player'

describe('EpisodePlayer media engine selection', () => {
  it('renders native Video for format="mp4" without HlsJsVideo', () => {
    const html = renderToStaticMarkup(
      createElement(EpisodePlayer, {
        src: 'https://cdn.example.com/ep1.mp4',
        format: 'mp4',
        title: 'Episode 1',
      })
    )

    expect(html).toContain('data-media-engine="native"')
    expect(html).not.toContain('data-media-engine="hlsjs"')
    expect(html).toContain('src="https://cdn.example.com/ep1.mp4"')
  })

  it('renders HlsJsVideo for format="hls"', () => {
    const html = renderToStaticMarkup(
      createElement(EpisodePlayer, {
        src: 'https://cdn.example.com/ep1.m3u8',
        format: 'hls',
        title: 'Episode 1',
      })
    )

    expect(html).toContain('data-media-engine="hlsjs"')
    expect(html).not.toContain('data-media-engine="native"')
  })

  it('defaults to HlsJsVideo when format is omitted', () => {
    const html = renderToStaticMarkup(
      createElement(EpisodePlayer, {
        src: 'https://cdn.example.com/ep1.m3u8',
        title: 'Episode 1',
      })
    )

    expect(html).toContain('data-media-engine="hlsjs"')
    expect(html).not.toContain('data-media-engine="native"')
  })

  it('forwards source.format from WatchEpisodePlayer to EpisodePlayer', () => {
    const mp4Html = renderToStaticMarkup(
      createElement(WatchEpisodePlayer, {
        malId: 1,
        episodeNumber: 1,
        animeTitle: 'Test Anime',
        sources: {
          sub: [
            {
              id: '10.animepahe.sub',
              provider: 'animepahe',
              serverName: 'MP4 Server',
              format: 'mp4',
              quality: '1080p',
              priority: 1,
              url: '/api/stream/10/9999999999/aaa',
            },
          ],
          dub: [],
        },
        subtitles: [],
        languages: [
          {
            kind: 'sub',
            language: 'ja',
            label: '日本語',
            sources: ['10.animepahe.sub'],
          },
        ],
      })
    )

    expect(mp4Html).toContain('data-media-engine="native"')
    expect(mp4Html).not.toContain('data-media-engine="hlsjs"')
  })

  describe('language options', () => {
    const hmac = 'a'.repeat(64)
    const make = (
      id: number,
      extra: Partial<EpisodePlaybackSource> = {}
    ): EpisodePlaybackSource => ({
      id: `${id}.sun.sub`,
      provider: 'sun',
      serverName: null,
      format: 'hls',
      quality: null,
      priority: id,
      url: `/api/stream/${id}/9999999999/${hmac}`,
      audioLanguage: 'ja',
      subtitleType: 'softsub' as const,
      hardsubLanguage: null,
      hasSubtitles: true,
      ...extra,
    })
    const render = (preferredLanguage: string, withDub = true) =>
      renderToStaticMarkup(
        createElement(WatchEpisodePlayer, {
          malId: 1,
          episodeNumber: 1,
          animeTitle: 'Test Anime',
          preferredLanguage,
          sources: {
            sub: [
              make(1),
              make(2, {
                subtitleType: 'hardsub',
                hardsubLanguage: 'es',
              }),
            ],
            dub: withDub
              ? [make(3, { audioLanguage: 'es-419', subtitleType: 'none' })]
              : [],
          },
          subtitles: [
            {
              id: 1,
              language: 'en',
              label: 'English',
              url: `/api/stream/1/9999999999/${hmac}/vtt/blob`,
            },
          ],
          languages: [
            {
              kind: 'sub',
              language: 'en',
              label: 'English',
              sources: ['1.sun.sub'],
            },
            {
              kind: 'hardsub',
              language: 'es',
              label: 'Español',
              sources: ['2.sun.sub'],
            },
            ...(withDub
              ? [
                  {
                    kind: 'dub' as const,
                    language: 'es-419',
                    label: 'Español (Latinoamérica)',
                    sources: ['3.sun.sub'],
                  },
                ]
              : []),
          ],
        })
      )

    it('starts on the subtitles in the preferred language, not on the dub', () => {
      const html = render('es-MX')
      expect(html).toContain(`/api/stream/2/9999999999/${hmac}`)
      expect(html).not.toContain(`/api/stream/3/9999999999/${hmac}`)
    })

    it('starts on the softsub option with its text track selected', () => {
      const html = render('en-US')
      expect(html).toContain(`/api/stream/1/9999999999/${hmac}`)
      expect(html).toContain('kind="subtitles"')
      expect(html).toContain('label="English"')
    })

    it('shows no SUB/DUB toggle nor source list outside the player menu', () => {
      const html = render('en')
      expect(html).not.toContain('aria-pressed')
      expect(html).not.toContain('>SUB<')
      expect(html).not.toContain('>DUB<')
    })

    it('loads no text track over the hardsub option even when tracks exist', () => {
      const html = render('es')
      expect(html).toContain(`/api/stream/2/9999999999/${hmac}`)
      expect(html).not.toContain('kind="subtitles"')
    })

    it('uses the hardsub source of a hardsub language without text tracks', () => {
      const html = render('es-ES', false)
      expect(html).toContain(`/api/stream/2/9999999999/${hmac}`)
      expect(html).not.toContain('kind="subtitles"')
    })
  })
})
