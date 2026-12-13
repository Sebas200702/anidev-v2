/**
 * Playlist parsing and height inference for quality normalization.
 *
 * @module domains/streaming/playlist/quality/helpers
 */
import {
  ASPECT_RATIO,
  ATTRIBUTE_SPLIT,
  BANDWIDTH_ATTRIBUTE,
  BANDWIDTH_HEIGHT_FLOOR,
  ESTIMATED_BANDWIDTH,
  FALLBACK_BANDWIDTH_PER_LINE,
  HEIGHT_TOKEN,
  LOWEST_INFERRED_HEIGHT,
  RESOLUTION_ATTRIBUTE,
  STREAM_INF_TAG,
} from './constants'
import type { HlsVariant, ParsedPlaylist } from './types'

/**
 * Parses the `EXT-X-STREAM-INF` entries of a playlist.
 *
 * @param text - Raw playlist body (CRLF or LF)
 * @returns Whether it is a master playlist, and its variants in order
 */
export const parsePlaylist = (text: string): ParsedPlaylist => {
  const lines = text.split(/\r?\n/)
  const variants: HlsVariant[] = []
  lines.forEach((raw, line) => {
    const trimmed = raw.trim()
    if (!trimmed.startsWith(STREAM_INF_TAG)) return
    const uriLine = lines.findIndex((next, at) => {
      const candidate = next.trim()
      return at > line && candidate !== '' && !candidate.startsWith('#')
    })
    if (uriLine === -1) return
    const attributes = trimmed.slice(STREAM_INF_TAG.length)
    const bandwidth = BANDWIDTH_ATTRIBUTE.exec(attributes)?.[1]
    const height = RESOLUTION_ATTRIBUTE.exec(attributes)?.[1]
    variants.push({
      uri: (lines[uriLine] ?? '').trim(),
      uriLine,
      attributes,
      line,
      ...(bandwidth ? { bandwidth: Number(bandwidth) } : {}),
      ...(height ? { height: Number(height) } : {}),
    })
  })
  return { isMaster: variants.length > 0, variants }
}

/**
 * Infers a variant height from its URL path, else from its BANDWIDTH.
 *
 * @param url - Variant URL or URI (relative allowed)
 * @param bandwidth - Declared BANDWIDTH in bits/s
 * @returns The height, or `undefined` when neither source tells
 */
export const inferHeight = (
  url: string,
  bandwidth?: number
): number | undefined => {
  const [path = ''] = url.split(/[?#]/)
  const fromPath = HEIGHT_TOKEN.exec(path)?.[1]
  if (fromPath) return Number(fromPath)
  if (bandwidth === undefined) return undefined
  const floor = BANDWIDTH_HEIGHT_FLOOR.find(([min]) => bandwidth >= min)
  return floor ? floor[1] : LOWEST_INFERRED_HEIGHT
}

/**
 * Typical BANDWIDTH of a height when nothing declared one.
 *
 * @param height - Video height in pixels
 * @returns Bits/s from the table, or a linear fallback off the table
 */
export const estimateBandwidth = (height: number): number =>
  ESTIMATED_BANDWIDTH[height] ?? height * FALLBACK_BANDWIDTH_PER_LINE

/**
 * Even 16:9 width of a height.
 *
 * @param height - Video height in pixels
 * @returns Width in pixels, rounded to an even number
 */
export const widthOf = (height: number): number =>
  Math.round((height * ASPECT_RATIO.width) / ASPECT_RATIO.height / 2) * 2

/**
 * Removes named attributes from an attribute list, honouring quoted values
 * that contain commas (`CODECS="avc1.64001f,mp4a.40.2"`).
 *
 * @param attributes - Raw attribute list
 * @param names - Attribute names to drop
 * @returns The remaining attributes, comma-joined
 */
export const stripAttributes = (
  attributes: string,
  names: readonly string[]
): string =>
  Array.from(attributes.matchAll(ATTRIBUTE_SPLIT), ([pair]) => pair)
    .filter((pair) => !names.includes(pair.split('=')[0] ?? ''))
    .join(',')
