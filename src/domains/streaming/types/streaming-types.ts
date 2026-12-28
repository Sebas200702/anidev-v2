/**
 * Cross-unit types for the streaming domain.
 *
 * @module domains/streaming/types/streaming-types
 * @remarks
 * Kept flat per the repo convention for pure-type layers. The anidev proxy
 * kind vocabulary maps onto the miruro bundle suffixes (`/pl.m3u8`,
 * `/seg.jpg`, `/sub.vtt`) via {@link module:domains/streaming/constants}.
 */

import type { SubtitleType } from '@streaming/languages'
import type { AlternativeQuality, SourceSkipTime } from '@streaming/schemas'

/**
 * Proxy URL kind carried in rewritten `/api/stream` paths.
 *
 * - `pl` — HLS playlist (master or media): served rewritten, every URI signed.
 * - `seg` — segment, init section or encryption key: streamed through with
 *   Range passthrough.
 * - `vtt` — subtitle track served as `.jpeg` upstream: normalized to
 *   `text/vtt`.
 * - `sb` — provider storyboard VTT: fetched directly and rewritten so every
 *   sprite cue points at a signed `sp` URL.
 * - `sp` — storyboard sprite image: streamed through, image types only.
 */
export type StreamProxyKind = 'pl' | 'seg' | 'vtt' | 'sb' | 'sp'

/** Flat request headers sent upstream (per-host defaults merged with row jsonb). */
export type UpstreamHeaders = Record<string, string>

/** Parsed shape of the catch-all `/api/stream/[...path]` param. */
export interface StreamPathParts {
  /** Source ref (`{episodeId}.{provider}.{audio}`) — the stable signed key. */
  sourceId: string
  /** Unix-seconds expiry embedded in the URL. */
  expiry: string
  /** Hex HMAC-SHA256 over `sourceId|expiry`. */
  hmac: string
  /** Rewritten sub-request kind; `null` for the manifest request itself. */
  kind: StreamProxyKind | null
  /** Sealed upstream URL for rewritten sub-requests; `null` for the manifest. */
  blob: string | null
  /** `full` for the cacheable whole-object mp4 variant; absent otherwise. */
  variant?: 'full'
}

/** Signature context inherited by every rewritten playlist URI. */
export interface PlaylistRewriteContext {
  sourceId: string
  expiry: string
  hmac: string
}

/** One upstream fetch target resolved by the orchestration service. */
export interface UpstreamTarget {
  /** Absolute upstream URL (unsealed from the row or a rewritten blob). */
  url: string
  /** Decided fetch behavior for this target. */
  kind: StreamProxyKind
  /** Upstream-host headers (per-host defaults merged with the row jsonb). */
  headers: UpstreamHeaders
  /** Client `Range` header passed through for byte-range serving. */
  range?: string
  /** When true, fetches the upstream URL directly instead of routing via keeply. */
  direct?: boolean
}

/** Signed playback source emitted by the episode detail API (S-C). */
export interface EpisodePlaybackSource {
  /** Source ref (`{episodeId}.{provider}.{audio}`). */
  id: string
  /** Upstream provider key (`sun`, `bee`, `miruro`, …). */
  provider: string
  /** Optional upstream server label. */
  serverName: string | null
  /** Container format (`hls`, `mp4`, `webm`). */
  format: string
  /** Optional resolution/quality label. */
  quality: string | null
  /** Preference order within an audio group (lower first). */
  priority: number
  /**
   * Per-request signed manifest path `/api/stream/{sourceId}/{expiry}/{hmac}`;
   * for a warm mp4, the cacheable `/api/stream/{sourceId}/{expiry}/{hmac}/full`.
   */
  url: string
  /** Canonical BCP-47 audio language code (`ja`, `en`, …). */
  audioLanguage: string
  /** Subtitle delivery mode for this source (`softsub`, `hardsub`, or `none`). */
  subtitleType: SubtitleType
  /** Canonical BCP-47 hardsub language code when `subtitleType === 'hardsub'`, otherwise `null`. */
  hardsubLanguage: string | null
  /** Whether subtitles are available for this source (softsub or hardsub). */
  hasSubtitles: boolean
  /**
   * Other sources of the same audio and subtitle mode at a different height
   * (case D). Present only when at least one exists; never names a server.
   */
  alternativeQualities?: AlternativeQuality[]
  /** Signed storyboard VTT path `/api/stream/{sourceId}/{expiry}/{hmac}/sb/{blob}`; absent when the source has none. */
  thumbnailsUrl?: string
  /** Opening/ending of this source's own file; absent when it states none. */
  skipTimes?: SourceSkipTime[]
}

/** Signed subtitle track emitted by the episode detail API (S-C). */
export interface EpisodePlaybackSubtitle {
  /** Subtitle id (position in the cached list, from 1). */
  id: number
  /**
   * Source the track belongs to (`EpisodePlaybackSource.provider`). The player
   * prefers the track of the playing source: one from another server drifts.
   */
  provider?: string
  /** Canonical BCP-47 subtitle language code (e.g. `en`, `es`, `pt-BR`). */
  language: string
  /** Human-readable native subtitle language label (e.g. `English`, `Español`). */
  label: string
  /** Per-request signed VTT path `/api/stream/{sourceId}/{expiry}/{hmac}/vtt/{blob}`. */
  url: string
}

/** Per-request signed playback payload attached to episode details. */
export interface EpisodePlayback {
  /** Subtitled sources ordered by `priority ASC, id ASC`. */
  sub: EpisodePlaybackSource[]
  /** Dubbed sources ordered by `priority ASC, id ASC`. */
  dub: EpisodePlaybackSource[]
  /** Subtitle tracks ordered by `id ASC`. */
  subtitles: EpisodePlaybackSubtitle[]
}
