/**
 * Types of the system playlist generators.
 *
 * @module domains/user/services/system-playlists/types
 */
import type { SystemPlaylistInput } from '@user/repositories/playlist'

/** One generator kind: reads the catalog and proposes playlists to upsert. */
export type PlaylistGenerator = () => Promise<SystemPlaylistInput[]>

/** Outcome of a generation run. */
export interface GenerationResult {
  upserted: number
  skipped: number
}
