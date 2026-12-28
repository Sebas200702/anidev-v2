/**
 * Row shape for the cached-source lookup.
 *
 * @module domains/streaming/repositories/episode-source/types
 */
import type { SourceSkipTime } from '@streaming/schemas'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'

/**
 * Narrow projection of a cached source for the playback proxy.
 *
 * @remarks Deliberately excludes `format`, `priority`, … — the proxy consumes
 * the SEALED token (`src`), the per-request header overrides (`headers`), the
 * serial id (the stable signed key) and the episode coordinates it needs to
 * refresh an expired link on demand. The resolved upstream URL is never
 * stored here: it exists only transiently at serve time, unsealed from `src`.
 */
export interface EpisodeSourceRow {
  /** Source ref (`{episodeId}.{provider}.{audio}`) — the stable signed reference. */
  id: string
  /** Opaque SEALED token or direct URL written by the provider; resolved via strategy map. */
  src: string
  /** Optional provider key used to select the upstream URL resolver strategy. */
  provider?: string
  /** Optional header overrides merged over the per-host defaults (jsonb). */
  headers: UpstreamHeaders | null
  /** Surrogate `episode.id` the source belongs to. */
  episodeId: number
  /** Parent anime MAL id (`episode.anime_id`). */
  malId: number
  /** Episode number within the anime. */
  episodeNumber: number
}

/**
 * Metadata projection of a cached source for episode playback listing.
 *
 * @remarks `src` is included optionally for server-side playability filtering
 * (allow-list validation) and MUST NEVER be serialized into
 * `EpisodePlaybackSource` responses returned to clients. `headers` is omitted.
 */
export interface EpisodePlaybackSourceRow {
  /** Source ref (`{episodeId}.{provider}.{audio}`) — the stable signed reference. */
  id: string
  /** Upstream provider key. */
  provider: string
  /** Optional upstream server label. */
  serverName: string | null
  /** Container format (`hls`, `mp4`, `webm`). */
  format: string
  /** Optional resolution/quality label. */
  quality: string | null
  /** Audio track variant (`sub` or `dub`). */
  audio: string
  /** Preference order within an audio group (lower first). */
  priority: number
  /** Canonical BCP-47 audio language written by the scraper; `null` on legacy rows. */
  audioLanguage: string | null
  /** Canonical BCP-47 hardsub language; `null` when none or legacy row. */
  hardsubLanguage: string | null
  /** Server-side opaque SEALED token or direct URL used only for playability filtering. */
  src?: string
  /** Provider storyboard VTT URL; sealed into a signed path before it leaves the server. */
  thumbnailsUrl?: string
  /** Opening/ending of this source's own file. */
  skipTimes?: SourceSkipTime[]
}

/**
 * Projection of a cached subtitle for per-request VTT URL minting.
 */
export interface EpisodeSubtitleRow {
  /** Position of the track in the cached list (1-based). */
  id: number
  /** Source the track belongs to, when the scraper said so. */
  provider?: string
  /** Subtitle language code or label. */
  language: string
  /** Upstream subtitle URL; sealed into a signed `/api/stream/.../vtt/{blob}` path. */
  src: string
}
