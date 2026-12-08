/**
 * Row shape for the streaming `episode_source` lookup.
 *
 * @module domains/streaming/repositories/episode-source/types
 */
import type { UpstreamHeaders } from '../../types/streaming-types'

/**
 * Narrow projection of an `episode_source` row for the playback proxy.
 *
 * @remarks Deliberately excludes `episodeId`, `provider`, `format`, … — the
 * proxy consumes the SEALED token (`src`), the per-request header overrides
 * (`headers`) and the serial id (the stable signed key). The resolved
 * upstream URL is never stored here: it exists only transiently at serve
 * time, unsealed from `src`.
 */
export interface EpisodeSourceRow {
  /** Serial id — the stable signed reference minted into `/api/stream` URLs. */
  id: number
  /** Opaque SEALED token or direct URL written by the provider; resolved via strategy map. */
  src: string
  /** Optional provider key used to select the upstream URL resolver strategy. */
  provider?: string
  /** Optional header overrides merged over the per-host defaults (jsonb). */
  headers: UpstreamHeaders | null
}

/**
 * Metadata projection of an `episode_source` row for episode playback listing.
 *
 * @remarks Deliberately omits `src` (sealed token) and `headers` (server-side
 * overrides) so neither ever crosses into the episode API response.
 */
export interface EpisodePlaybackSourceRow {
  /** Serial id — the stable signed reference minted into `/api/stream` URLs. */
  id: number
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
}

/**
 * Projection of an `episode_subtitle` row for per-request VTT URL minting.
 */
export interface EpisodeSubtitleRow {
  /** Serial `episode_subtitle.id`. */
  id: number
  /** Subtitle language code or label. */
  language: string
  /** Upstream subtitle URL; sealed into a signed `/api/stream/.../vtt/{blob}` path. */
  src: string
}
