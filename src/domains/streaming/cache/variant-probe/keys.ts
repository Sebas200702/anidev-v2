/**
 * Dragonfly keys for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/keys
 */

/** Probe result key for one source. */
export const buildVariantProbeKey = (sourceId: string): string =>
  `variant-probe:${sourceId}`

/**
 * Origin + pathname of a media playlist URL, the identity a probe result is
 * valid for (the query carries rotating tokens and is ignored).
 */
export const toProbeBase = (url: string): string => {
  const { origin, pathname } = new URL(url)
  return `${origin}${pathname}`
}
