/**
 * Fixtures shared by the episode engine tests.
 *
 * @module domains/player/__tests__/helpers/episode
 */
import type {
  EpisodePlaybackSource,
  PlaybackData,
} from '@player/engines/episode/types'
import type { EpisodeItem } from '@player/types'

/** A signed HLS source. */
export const hlsSource: EpisodePlaybackSource = {
  id: '1.sun.sub',
  provider: 'sun',
  serverName: 'Kiwi',
  format: 'hls',
  quality: '1080p',
  priority: 10,
  url: '/api/stream/1.sun.sub/9999999999/deadbeef',
}

/** Playback with two subtitled sources and a Spanish option. */
export const playbackData = (
  sources: EpisodePlaybackSource[] = [
    hlsSource,
    { ...hlsSource, id: '1.moon.sub', priority: 20 },
  ]
): PlaybackData => ({
  sources: { sub: sources, dub: [] },
  subtitles: [],
  languages: [
    {
      kind: 'sub',
      language: 'es',
      label: 'Español',
      sources: sources.map(({ id }) => id),
    },
  ],
})

/** A queue item for episode 3 of anime 52991. */
export const episodeItem = (
  overrides: Partial<EpisodeItem> = {}
): EpisodeItem => ({
  uid: 'ep-uid',
  kind: 'episode',
  resourceId: 'episode:52991:3',
  title: 'Episodio 3',
  subtitle: 'Sousou no Frieren',
  durationSeconds: 1440,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 52991, episodeId: '9001', number: 3 },
  ...overrides,
})
