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
 * Regex run on the URL pathname; its first capture group is the height token
 * to substitute.
 */
export interface SiblingPattern {
  match: RegExp
}

/** `/<height>/index.m3u8`, `/<height>p/index.m3u8`: right before the file name. */
const PATH_SEGMENT: SiblingPattern = {
  match: /\/(2160|1440|1080|720|480|360|240)(?=p?\/[^/]+\.m3u8$)/,
}
/** `ep_<height>p.m3u8`, `ep-<height>.m3u8`: on the file name only. */
const SUFFIX_P: SiblingPattern = {
  match: /[_-](2160|1440|1080|720|480|360|240)(?=p?\.m3u8$)/,
}

/** Sibling patterns by lower-cased provider of the cached playback source. */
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
 * @param provider - Provider of the cached playback source
 * @returns The patterns, or an empty list for a provider without any
 */
export const getSiblingPatterns = (
  provider: string
): readonly SiblingPattern[] =>
  VARIANT_SIBLING_PATTERNS[provider.trim().toLowerCase()] ?? []
