/**
 * Unit-specific option types for the streaming crypto unit.
 *
 * @module domains/streaming/crypto/types
 */

/** Options for {@link module:domains/streaming/crypto/proxy-url.buildProxyUrl}. */
export interface BuildProxyUrlOptions {
  /** Proxy base to route through; defaults to the s1 mirror. */
  proxy?: string
  /** Append the bundle's `~anon` rotation marker (`nr`'s rotate flag). */
  rotate?: boolean
}
