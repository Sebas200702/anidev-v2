/**
 * Shared types of the crowd verifier (S29).
 *
 * @module scripts/scene-index/crowd-types
 */
import type { CrowdQueueEntry } from '@search/services/scene-crowd'

/** Queue entry plus how many times the verifier already failed on it. */
export interface CrowdEntry extends CrowdQueueEntry {
  attempts: number
}

export interface VerifyOptions {
  /** Random frames of a batch that are decoded and compared. */
  k: number
  /** Matching frames needed to accept (capped at the frames checked). */
  minMatch: number
}

/** Decision of the spot-check over one batch. */
export interface Verdict {
  outcome: 'accept' | 'reject'
  matches: number
  checked: number
  required: number
}

/** A frame decoded by the verifier at `tMs` of the episode timeline. */
export interface DecodedFrame {
  tMs: number
  phash: bigint
  dhash: bigint
}

/** A claimed frame with its hashes parsed. */
export interface ClaimedFrame {
  ptsMs: number
  phash: bigint
  dhash: bigint
}

/** Row written to `scene_frame`. */
export interface CrowdRow {
  animeId: number
  episode: number
  ptsMs: number
  phash: bigint
  dhash: bigint
  source: string
}

/** Minimal `pg` surface (mocked in tests). */
export interface Queryable {
  query(
    text: string,
    values?: unknown[]
  ): Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>
}
