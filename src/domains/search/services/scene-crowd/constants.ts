/**
 * Limits and Dragonfly keys of the crowd scene contribution flow (S29).
 *
 * @module domains/search/services/scene-crowd/constants
 * @remarks
 * The queue/flag/used keys are operational state, not cached payloads, so
 * their `v1` is part of the literal (a shape change introduces `v2`) and they
 * are intentionally not in `CACHE_VERSIONS`.
 */

/** Contribution token lifetime: 6 hours. */
export const TOKEN_TTL_MS = 6 * 60 * 60 * 1000
/** Longest media span of one batch. */
export const MAX_BATCH_SPAN_MS = 300_000
/** Most frames in one batch. */
export const MAX_BATCH_FRAMES = 1000
/** Fastest accepted sampling rate (3 fps + jitter margin). */
export const MAX_FRAMES_PER_SECOND = 3.2
/** Sampling rate answered to fine pointers (desktop). */
export const FPS_FINE = 3
/** Sampling rate answered to coarse pointers (touch). */
export const FPS_COARSE = 1.5
/** Longest episode duration a session may declare (4 h). */
export const MAX_DURATION_MS = 4 * 60 * 60 * 1000
/** Body ceiling of a batch request. */
export const MAX_BATCH_BODY_BYTES = 256 * 1024
/** Verification queue (Dragonfly list). */
export const QUEUE_KEY = 'scene:crowd:queue:v1'
/** Queue length kept; the oldest entries beyond it are dropped. */
export const QUEUE_MAX_LENGTH = 2000
/** How long an IP stays flagged: 24 hours. */
export const FLAG_TTL_SECONDS = 24 * 60 * 60

/** Flag key of an IP hash (set by the verifier on a rejected batch). */
export const flagKey = (ipHash: string) => `scene:crowd:flag:v1:${ipHash}`
/** Single-use key of a token nonce and batch start. */
export const usedKey = (nonce: string, startMs: number) =>
  `scene:crowd:used:v1:${nonce}:${startMs}`
