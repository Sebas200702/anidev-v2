/**
 * Master playlist synthesis and RESOLUTION annotation.
 *
 * @module domains/streaming/playlist/quality/master
 */
import {
  estimateBandwidth,
  inferHeight,
  parsePlaylist,
  widthOf,
} from './helpers'
import type { SynthVariant } from './types'

/**
 * Scales a declared bandwidth to another height, linearly in height.
 *
 * @remarks Keeps a synthesized ladder monotonic: a higher height never gets a
 * lower bandwidth than a lower one.
 *
 * @param declared - Declared BANDWIDTH of the known variant
 * @param from - Height of the known variant
 * @param to - Height to estimate
 * @returns Estimated bits/s
 */
export const scaleBandwidth = (
  declared: number,
  from: number,
  to: number
): number => Math.round((declared * to) / from)

/**
 * Builds a master playlist listing the given variants, highest first.
 *
 * @remarks One variant per height: when two share a height the first given
 * wins.
 *
 * @param variants - Variants with absolute or relative URLs
 * @returns Master playlist text with 16:9 RESOLUTION and a BANDWIDTH (the
 * known one, else estimated from the height)
 */
export const synthesizeMaster = (variants: readonly SynthVariant[]): string => {
  const seen = new Set<number>()
  const entries = variants
    .filter(({ height }) => !seen.has(height) && seen.add(height))
    .toSorted((a, b) => b.height - a.height)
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
 * @remarks Height comes from the variant URL path, else from BANDWIDTH. A
 * variant where neither tells, or whose inferred height another variant
 * already has, is left untouched (the client labels it from the level's video
 * height), so the menu never lists the same height twice. Line endings are
 * normalized to LF.
 *
 * @param text - Raw master playlist
 * @returns The playlist with `RESOLUTION` filled where it was missing
 */
export const annotateResolutions = (text: string): string => {
  const lines = text.split(/\r?\n/)
  const { variants } = parsePlaylist(text)
  const taken = new Set(variants.flatMap(({ height }) => height ?? []))
  const byBandwidth = [...variants].sort(
    (a, b) => (b.bandwidth ?? 0) - (a.bandwidth ?? 0)
  )
  for (const variant of byBandwidth) {
    if (variant.height !== undefined) continue
    const height = inferHeight(variant.uri, variant.bandwidth)
    if (height === undefined || taken.has(height)) continue
    taken.add(height)
    lines[variant.line] =
      `#EXT-X-STREAM-INF:${variant.attributes},RESOLUTION=${widthOf(height)}x${height}`
  }
  return lines.join('\n')
}
