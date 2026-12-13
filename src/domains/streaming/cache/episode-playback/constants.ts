/**
 * Constants for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/constants
 */

/** A fully resolved episode is kept for a day: links and data self-expire. */
export const EPISODE_PLAYBACK_TTL_SECONDS = 86_400

/** A partial entry (slow providers pending) is only a short-lived stopgap. */
export const EPISODE_PLAYBACK_PARTIAL_TTL_SECONDS = 60

/** How long a written entry also lives in process memory (Redis-outage fallback). */
export const EPISODE_PLAYBACK_MEMORY_TTL_MS = 120_000

/** Cap on in-process entries so the fallback never grows unbounded. */
export const EPISODE_PLAYBACK_MEMORY_MAX_ENTRIES = 200
