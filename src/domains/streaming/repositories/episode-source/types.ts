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
  /** Opaque SEALED token written by the scraper; unsealed at serve time. */
  src: string
  /** Optional header overrides merged over the per-host defaults (jsonb). */
  headers: UpstreamHeaders | null
}
