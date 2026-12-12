/**
 * Per-provider sibling variant patterns (HLS quality case C).
 *
 * @module domains/streaming/providers/variant-patterns
 * @remarks
 * A provider that serves one media playlist per quality under a predictable
 * URL lists here how the height appears in that URL. Providers absent from
 * the map are never probed. Only direct-URL providers are listed: sibling
 * probes are plain HEAD requests, which keeply-routed providers (`sun`,
 * `bee`, `hop`, `knob`) cannot answer.
 */

/**
 * Regex whose first capture group is the height token to substitute.
 */
export interface SiblingPattern {
  match: RegExp
}

const PATH_SEGMENT: SiblingPattern = {
  match: /\/(2160|1440|1080|720|480|360|240)(?=\/)/,
}
const SUFFIX_P: SiblingPattern = {
  match: /[_-](2160|1440|1080|720|480|360|240)(?=p[._/]|p$)/,
}

/** Sibling patterns by lower-cased `episode_source.provider`. */
export const VARIANT_SIBLING_PATTERNS: Readonly<
  Record<string, readonly SiblingPattern[]>
> = {
  direct: [PATH_SEGMENT, SUFFIX_P],
  jkanime: [PATH_SEGMENT, SUFFIX_P],
  tatakai: [PATH_SEGMENT, SUFFIX_P],
}

/**
 * Returns the sibling patterns of a provider.
 *
 * @param provider - `episode_source.provider`
 * @returns The patterns, or an empty list for a provider without any
 */
export const getSiblingPatterns = (
  provider: string
): readonly SiblingPattern[] =>
  VARIANT_SIBLING_PATTERNS[provider.trim().toLowerCase()] ?? []
