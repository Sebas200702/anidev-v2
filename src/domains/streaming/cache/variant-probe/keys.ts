/**
 * Dragonfly keys for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/keys
 */

/** Probe result key for one source. */
export const buildVariantProbeKey = (sourceId: number): string =>
  `variant-probe:${sourceId}`
