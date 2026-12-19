/**
 * Public exports for the `providers` unit.
 *
 * @module domains/streaming/providers
 */
export {
  resolveDirectUrl,
  resolveProviderStrategy,
  resolveSealedUrl,
  type StreamProviderStrategy,
} from './resolver'
export {
  getSiblingPatterns,
  type SiblingPattern,
  VARIANT_SIBLING_PATTERNS,
} from './variant-patterns'
