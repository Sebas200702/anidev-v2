/**
 * @module domains/search/repositories/scene-coverage/types
 */

/** Half-open media range `[startMs, endMs)`. */
export interface CoverageRange {
  startMs: number
  endMs: number
}
