/**
 * Length of an HLS source, read from its playlist.
 *
 * @module domains/streaming/services/source-duration/playlist
 */
import { parsePlaylist } from '@streaming/playlist/quality'

const SEGMENT_LENGTH = /^#EXTINF:\s*([\d.]+)/gm

/** Every quality has the same length, so the first one of a master is enough. */
export const firstVariantUrl = (
  text: string,
  baseUrl: string
): string | undefined => {
  const [variant] = parsePlaylist(text).variants
  return variant ? new URL(variant.uri, baseUrl).toString() : undefined
}

/** Seconds a media playlist lasts, `undefined` when it lists no segment. */
export const playlistSeconds = (text: string): number | undefined => {
  let seconds = 0
  for (const [, length] of text.matchAll(SEGMENT_LENGTH))
    seconds += Number(length) || 0
  return seconds > 0 ? seconds : undefined
}
