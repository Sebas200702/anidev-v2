/**
 * Playlist parsing and height inference for quality normalization.
 *
 * @module domains/streaming/playlist/quality/helpers
 */
import {
  BANDWIDTH_HEIGHT_FLOOR,
  HEIGHT_TOKEN,
  LOWEST_INFERRED_HEIGHT,
} from './constants'
import type { HlsVariant, ParsedPlaylist } from './types'

const STREAM_INF = '#EXT-X-STREAM-INF:'
const BANDWIDTH = /(?:^|,)BANDWIDTH=(\d+)/
const RESOLUTION = /(?:^|,)RESOLUTION=\d+x(\d+)/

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
    if (!trimmed.startsWith(STREAM_INF)) return
    const uriLine = lines.findIndex((next, at) => {
      const candidate = next.trim()
      return at > line && candidate !== '' && !candidate.startsWith('#')
    })
    if (uriLine === -1) return
    const attributes = trimmed.slice(STREAM_INF.length)
    const bandwidth = BANDWIDTH.exec(attributes)?.[1]
    const height = RESOLUTION.exec(attributes)?.[1]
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
