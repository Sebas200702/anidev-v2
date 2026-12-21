/**
 * Scene layer (S21) constants. Calibrated on the 100-anime pilot, see
 * `docs/research/scene-index-pilot-100.md`.
 *
 * @module domains/search/services/image-search/scene-config
 */

/**
 * Highest combined pHash+dHash Hamming distance (of 128 bits) the scene layer
 * accepts. Source: report section "Non-discriminative frames and the filter
 * (S20a)", row `phash+dhash, 3 fps, trim hashTrim, filter index`: 0-FP
 * threshold 12 (random 0/100 and hard 0/190 negatives rejected, coverage
 * 84.6 % of the positives). The 95 %-acceptance point (16) already lets
 * hard negatives through, so it is not used.
 *
 * Frames within distance 7 are guaranteed candidates of the banded lookup
 * (pigeonhole); between 8 and 12 a frame is a candidate when it shares one of
 * the eight 16-bit bands (about 85 % at distance 12 for uniform bit flips).
 */
export const SCENE_MAX_DISTANCE = 12

/** Candidate rows the repository re-ranks and returns (S21: top 1000). */
export const SCENE_CANDIDATE_LIMIT = 1_000

/** Hits of one episode within this many ms form one match (trace.moe: 5 s). */
export const SCENE_GROUP_WINDOW_MS = 5_000

/** Matches kept after grouping (trace.moe returns 10). */
export const SCENE_MATCH_LIMIT = 10

/** Cap of the whole scene step, also bounded by the shared S8 deadline. */
export const SCENE_STEP_TIMEOUT_MS = 5_000

/** Hash bits compared (pHash 64 + dHash 64): the similarity denominator. */
export const SCENE_HASH_BITS = 128
