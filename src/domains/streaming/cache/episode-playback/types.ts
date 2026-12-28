/**
 * Types for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/types
 */
import type { SourceSkipTime } from '@streaming/schemas'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'

/** One resolved source as the scraper returned it, keyed by its ref. */
interface CachedSource {
  /** `{episodeId}.{provider}.{audio}` — the stable signed reference. */
  ref: string
  provider: string
  serverName: string | null
  format: string
  quality: string | null
  audio: string
  priority: number
  /** Opaque SEALED token or direct URL; never sent to clients. */
  src: string
  headers: UpstreamHeaders | null
  audioLanguage: string | null
  hardsubLanguage: string | null
  /** Provider storyboard (WebVTT with sprite cues); absent when none. */
  thumbnails?: CachedThumbnails
  /** Opening/ending of this source's own file; absent when it states none. */
  skipTimes?: SourceSkipTime[]
}

/** Storyboard reference as the scraper returned it; never sent to clients. */
interface CachedThumbnails {
  url: string
  headers?: UpstreamHeaders
}

/** One resolved subtitle track. */
interface CachedSubtitle {
  /** Source the track belongs to; absent on entries cached before. */
  provider?: string
  language: string
  src: string
}

/** Everything playable for one episode, as cached for a day. */
export interface CachedEpisodePlayback {
  episodeId: number
  malId: number
  episodeNumber: number
  /** `false` while slower providers still run. */
  complete: boolean
  /** Epoch ms the entry was written. */
  storedAt: number
  sources: CachedSource[]
  subtitles: CachedSubtitle[]
}
