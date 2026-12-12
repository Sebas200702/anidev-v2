/**
 * Master playlist synthesis and RESOLUTION annotation.
 *
 * @module domains/streaming/playlist/quality/master
 */
import { ESTIMATED_BANDWIDTH } from './constants'
import { inferHeight, parsePlaylist } from './helpers'
import type { SynthVariant } from './types'

const widthOf = (height: number): number =>
  Math.round((height * 16) / 9 / 2) * 2

const estimateBandwidth = (height: number): number =>
  ESTIMATED_BANDWIDTH[height] ?? height * 5_000

/**
 * Builds a master playlist listing the given variants, highest first.
 *
 * @param variants - Variants with absolute or relative URLs
 * @returns Master playlist text with estimated BANDWIDTH and 16:9 RESOLUTION
 */
export const synthesizeMaster = (variants: readonly SynthVariant[]): string => {
  const entries = [...variants]
    .sort((a, b) => b.height - a.height)
    .flatMap(({ url, height, bandwidth, extraAttributes }) => [
      [
        `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth ?? estimateBandwidth(height)}`,
        `RESOLUTION=${widthOf(height)}x${height}`,
        ...(extraAttributes ? [extraAttributes] : []),
      ].join(','),
      url,
    ])
  return ['#EXTM3U', ...entries].join('\n')
}

/**
 * Adds an inferred `RESOLUTION` to master variants that lack one (case B).
 *
 * @remarks Height comes from the variant URL path, else from BANDWIDTH; a
 * variant where neither tells is left untouched (the client labels it from
 * the level's video height).
 *
 * @param text - Raw master playlist
 * @param baseUrl - Upstream URL of the master
 * @returns The playlist with `RESOLUTION` filled where it was missing
 */
export const annotateResolutions = (text: string, baseUrl: string): string => {
  const lines = text.split(/\r?\n/)
  for (const variant of parsePlaylist(text).variants) {
    if (variant.height !== undefined) continue
    const height = inferHeight(variant.uri, variant.bandwidth)
    if (height === undefined) continue
    lines[variant.line] =
      `#EXT-X-STREAM-INF:${variant.attributes},RESOLUTION=${widthOf(height)}x${height}`
  }
  return lines.join('\n')
}
