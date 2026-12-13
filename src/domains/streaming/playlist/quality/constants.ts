/**
 * Constants for HLS quality normalization.
 *
 * @module domains/streaming/playlist/quality/constants
 */

/** Heights recognised as a quality token in a URL path. */
export const KNOWN_HEIGHTS = [2160, 1440, 1080, 720, 480, 360, 240] as const

/** Matches a known height as a whole path token (`/720/`, `_1080p`, `-480.`). */
export const HEIGHT_TOKEN = new RegExp(
  `(?:^|[/_.-])(${KNOWN_HEIGHTS.join('|')})p?(?=[/_.-]|$)`
)

/**
 * Lower BANDWIDTH bound (bits/s) of each height inferred from bandwidth alone,
 * highest first. Nothing above 1080 is inferred this way: only a path token
 * can say a stream is 1440 or 2160.
 */
export const BANDWIDTH_HEIGHT_FLOOR: ReadonlyArray<readonly [number, number]> =
  [
    [2_200_000, 1080],
    [1_300_000, 720],
    [800_000, 480],
    [450_000, 360],
  ]

/** Height assumed below every {@linkcode BANDWIDTH_HEIGHT_FLOOR} bound. */
export const LOWEST_INFERRED_HEIGHT = 240

/**
 * Typical BANDWIDTH (bits/s) of anime encodes per height, used only when no
 * declared bandwidth exists. Each value up to 1080 sits inside its own
 * inference band, so an estimate infers back to its height.
 */
export const ESTIMATED_BANDWIDTH: Readonly<Record<number, number>> = {
  2160: 12_000_000,
  1440: 6_000_000,
  1080: 3_000_000,
  720: 1_800_000,
  480: 1_000_000,
  360: 600_000,
  240: 350_000,
}

/** Bits/s per line of height for a height missing from the table. */
export const FALLBACK_BANDWIDTH_PER_LINE = 3000

/** Heights probed as siblings of a single-variant source (at most 4 requests). */
export const SIBLING_LADDER = [1080, 720, 480, 360] as const

/** Aspect ratio of synthesized RESOLUTION values. */
export const ASPECT_RATIO = { width: 16, height: 9 } as const

/** Attribute-list line that starts a variant. */
export const STREAM_INF_TAG = '#EXT-X-STREAM-INF:'

/** `BANDWIDTH` attribute (never `AVERAGE-BANDWIDTH`). */
export const BANDWIDTH_ATTRIBUTE = /(?:^|,)BANDWIDTH=(\d+)/

/** `RESOLUTION` attribute, capturing the height. */
export const RESOLUTION_ATTRIBUTE = /(?:^|,)RESOLUTION=\d+x(\d+)/

/** Splits an attribute list on commas outside quotes. */
export const ATTRIBUTE_SPLIT = /(?:[^,"]|"[^"]*")+/g

/** Attributes the synthesizer writes itself. */
export const SYNTH_ATTRIBUTES = ['BANDWIDTH', 'RESOLUTION'] as const

/** Attributes that describe one encode and so must not be copied to siblings. */
export const SIBLING_STRIPPED_ATTRIBUTES = [
  ...SYNTH_ATTRIBUTES,
  'AVERAGE-BANDWIDTH',
  'CODECS',
] as const
