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

/** Lower BANDWIDTH bound (bits/s) of each height, highest first. */
export const BANDWIDTH_HEIGHT_FLOOR: ReadonlyArray<readonly [number, number]> =
  [
    [3_500_000, 1080],
    [1_800_000, 720],
    [900_000, 480],
    [400_000, 360],
  ]

/** Height assumed below every {@linkcode BANDWIDTH_HEIGHT_FLOOR} bound. */
export const LOWEST_INFERRED_HEIGHT = 240

/** Typical BANDWIDTH (bits/s) of anime encodes per height, for synthesis. */
export const ESTIMATED_BANDWIDTH: Readonly<Record<number, number>> = {
  2160: 12_000_000,
  1440: 8_000_000,
  1080: 5_000_000,
  720: 2_800_000,
  480: 1_400_000,
  360: 800_000,
  240: 400_000,
}

/** Heights probed as siblings of a single-variant source (at most 4 requests). */
export const SIBLING_LADDER = [1080, 720, 480, 360] as const
