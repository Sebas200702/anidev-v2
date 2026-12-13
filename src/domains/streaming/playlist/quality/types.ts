/**
 * Types for HLS quality normalization.
 *
 * @module domains/streaming/playlist/quality/types
 */

/**
 * Quality normalization case of a resolved source.
 *
 * - `A` — master with two or more variants and RESOLUTION: pass through.
 * - `B` — master with two or more variants, some without RESOLUTION.
 * - `C` — single variant or media playlist with predictable sibling variants.
 * - `D` — single quality, but other sources offer alternative qualities.
 * - `E` — single quality, nothing else.
 */
export type QualityCase = 'A' | 'B' | 'C' | 'D' | 'E'

/** One `EXT-X-STREAM-INF` entry of a master playlist. */
export interface HlsVariant {
  /** URI exactly as written in the playlist. */
  uri: string
  /** Declared `BANDWIDTH`, when present. */
  bandwidth?: number
  /** Declared `RESOLUTION` height, when present. */
  height?: number
  /** Raw attribute list after `EXT-X-STREAM-INF:`. */
  attributes: string
  /** Index of the `EXT-X-STREAM-INF` line. */
  line: number
  /** Index of the URI line that follows it. */
  uriLine: number
}

/** Result of parsing a playlist body. */
export interface ParsedPlaylist {
  isMaster: boolean
  variants: HlsVariant[]
}

/** Input of {@linkcode classifyPlaylist}. */
export interface ClassifyInput {
  /** Raw upstream playlist body. */
  text: string
  /** Upstream URL of the playlist (provider base). */
  baseUrl: string
  /** Provider of the cached playback source. */
  provider: string
  /** Whether other sources of the same audio/subtitle mode exist. */
  hasPeerSources: boolean
}

/** A variant to list in a synthesized master playlist. */
export interface SynthVariant {
  /** Absolute upstream URL of the media playlist. */
  url: string
  height: number
  /** Known bandwidth; estimated from the height when omitted. */
  bandwidth?: number
  /** Extra attributes copied verbatim (`SUBTITLES="subs"`). */
  extraAttributes?: string
}

/** A sibling variant URL guessed from a provider pattern. */
export interface SiblingCandidate {
  url: string
  height: number
}

/** Predicted siblings of a single-variant source. */
export interface SiblingPlan {
  /** Height of the known playlist, read from the matched path token. */
  height: number
  candidates: SiblingCandidate[]
}
