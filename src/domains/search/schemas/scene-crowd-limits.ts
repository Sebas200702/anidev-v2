/**
 * Limits of a crowd scene contribution batch (S29), shared by the request
 * schemas, the batch validation and the services.
 *
 * @module domains/search/schemas/scene-crowd-limits
 */

/** Longest media span of one batch. */
export const MAX_BATCH_SPAN_MS = 300_000

/** Most frames in one batch. */
export const MAX_BATCH_FRAMES = 1000

/** Fastest accepted sampling rate (3 fps + jitter margin). */
export const MAX_FRAMES_PER_SECOND = 3.2

/** Longest episode duration a session may declare (6 h). */
export const MAX_DURATION_MS = 6 * 60 * 60 * 1000
