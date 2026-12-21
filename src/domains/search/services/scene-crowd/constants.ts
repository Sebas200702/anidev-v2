/**
 * Limits and Dragonfly keys of the crowd scene contribution flow (S29).
 *
 * @module domains/search/services/scene-crowd/constants
 * @remarks
 * The queue/flag/used keys are operational state; their versions still live
 * in `CACHE_VERSIONS` (a shape change bumps the entry).
 */

import { CACHE_VERSIONS } from '@lib/cache/versions'

export * from '@search/schemas/scene-crowd-limits'

/** Contribution token lifetime: 6 hours. */
export const TOKEN_TTL_MS = 6 * 60 * 60 * 1000
/** Sampling rate answered to fine pointers (desktop). */
export const FPS_FINE = 3
/** Sampling rate answered to coarse pointers (touch). */
export const FPS_COARSE = 1.5
/** Body ceiling of a batch request. */
export const MAX_BATCH_BODY_BYTES = 256 * 1024
/** Verification queue (Dragonfly list). */
export const QUEUE_KEY = `scene:crowd:queue:v${CACHE_VERSIONS.sceneCrowdQueue}`
/** Queue length kept (500 x <= ~64 KB per entry = ~32 MB worst case); the oldest entries beyond it are dropped. */
export const QUEUE_MAX_LENGTH = 500
/** How long an IP stays flagged: 24 hours. */
export const FLAG_TTL_SECONDS = 24 * 60 * 60

/** Flag key of an IP hash (set by the verifier on a rejected batch). */
export const flagKey = (ipHash: string) =>
  `scene:crowd:flag:v${CACHE_VERSIONS.sceneCrowdFlag}:${ipHash}`
/** Single-use key of a token nonce and batch start. */
export const usedKey = (nonce: string, startMs: number) =>
  `scene:crowd:used:v${CACHE_VERSIONS.sceneCrowdUsed}:${nonce}:${startMs}`
/** Pending-marker bucket: one minute of media. */
export const PENDING_BUCKET_MS = 60_000
/** Queued entries one IP hash may have per window. */
export const IP_QUEUE_MAX = 30
/** Window of the per-IP queued-entry cap: 6 hours. */
export const IP_QUEUE_WINDOW_SECONDS = 6 * 60 * 60

/** Marker that a minute of an episode is queued and not yet verified. */
export const pendingKey = (animeId: number, episode: number, startMs: number) =>
  `scene:crowd:pending:v${CACHE_VERSIONS.sceneCrowdPending}:${animeId}:${episode}:${Math.floor(startMs / PENDING_BUCKET_MS)}`
/** Counter of queued entries per IP hash. */
export const ipQueueKey = (ipHash: string) =>
  `scene:crowd:ipq:v${CACHE_VERSIONS.sceneCrowdIpq}:${ipHash}`
