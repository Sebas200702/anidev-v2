/**
 * Hash layer 0 (S13) thresholds. PROVISIONAL: calibrated against positives
 * and negatives in task T14; do not treat as final.
 *
 * @module domains/search/services/image-search/hash-config
 */

/** Maximum pHash Hamming distance (of 64 bits) for a perceptual match. */
export const HASH_MAX_PHASH_DISTANCE = 8

/** Maximum dHash Hamming distance (of 64 bits) for a perceptual match. */
export const HASH_MAX_DHASH_DISTANCE = 10

/** Nearest rows requested from the repository. */
export const HASH_NEAREST_LIMIT = 10

/** Time cap of the whole hash step (also bounded by the shared deadline). */
export const HASH_STEP_TIMEOUT_MS = 800

/** Modes that run the hash layer; forced-provider modes want that provider. */
export const HASH_MODES = ['auto'] as const

/**
 * Most automatic (`llm` / `trace_moe`) learned rows kept; write-back skips
 * once reached, which bounds the perceptual full scan.
 */
export const LEARNED_AUTOMATIC_CAP = 200_000
