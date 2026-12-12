/**
 * Types for the source failure memory.
 *
 * @module domains/streaming/cache/source-health/types
 */

/** Failure counts keyed by source ref; absent means no failures. */
export type SourceFailureCounts = Map<string, number>
