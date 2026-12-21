/**
 * @module domains/search/services/scene-crowd/types
 */

/** Half-open media range `[startMs, endMs)`. */
export interface MediaRange {
  startMs: number
  endMs: number
}

/** Claims carried (signed) by a contribution token. */
export interface TokenClaims {
  /** MAL anime id. */
  a: number
  /** Episode number. */
  e: number
  /** Stream source id the frames come from. */
  s: string
  /** HMAC-SHA256 of the client IP (never the raw IP). */
  ip: string
  /** Expiry, epoch milliseconds. */
  exp: number
  /** Random nonce (single-use key). */
  n: string
}

/** One sampled frame: time and the two 64-bit hashes as 16 hex chars. */
export interface CrowdFrame {
  t: number
  p: string
  d: string
}

/** Validated batch body. */
export interface CrowdBatch {
  token: string
  startMs: number
  endMs: number
  frames: CrowdFrame[]
}

/** Queue entry consumed by the verifier script. */
export interface CrowdQueueEntry {
  animeId: number
  episode: number
  sourceId: string
  startMs: number
  endMs: number
  frames: CrowdFrame[]
  ipHash: string
  receivedAt: number
}

/** Session answer. */
export interface CrowdSession {
  token: string | null
  wanted: MediaRange[]
  fps: number
  expiresAt: number | null
}
