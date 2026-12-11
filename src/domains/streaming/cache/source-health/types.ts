/**
 * Types for the source failure memory.
 *
 * @module domains/streaming/cache/source-health/types
 */

/** Failure counts keyed by `episode_source.id`; absent means no failures. */
export type SourceFailureCounts = Map<number, number>
