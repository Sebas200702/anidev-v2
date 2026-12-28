/**
 * How long the file of a source is, from its playlists or the element.
 *
 * @module domains/player/engines/episode/own-tracks/lengths
 */
import { parsePlaylist } from '@streaming/playlist/quality'
import type { EpisodeContext } from '@player/engines/episode/context'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'

const SEGMENT_LENGTH = /^#EXTINF:\s*([\d.]+)/gm

/**
 * Seconds of an HLS source: the master, then one variant. `undefined` for
 * another format or a failed read.
 */
export const sourceSeconds = async (
  ctx: EpisodeContext,
  { format, url }: EpisodePlaybackSource
): Promise<number | undefined> => {
  if (format !== 'hls') return undefined
  const { signal } = ctx.controller
  const read = async (address: URL) => {
    const response = await (ctx.fetchImpl ?? fetch)(address.toString(), {
      signal,
    })
    return response.ok ? response.text() : ''
  }
  try {
    const master = new URL(url, globalThis.location?.href ?? 'http://localhost')
    let text = await read(master)
    const [variant] = parsePlaylist(text).variants
    if (variant) text = await read(new URL(variant.uri, master))
    let seconds = 0
    for (const [, length] of text.matchAll(SEGMENT_LENGTH))
      seconds += Number(length) || 0
    return seconds > 0 ? seconds : undefined
  } catch {
    return undefined
  }
}

/**
 * Seconds of the file of `playing`: the length noted when it opened, else the
 * element's, waiting for its metadata. `undefined` once another source plays
 * or the episode is left.
 */
export const playingSeconds = async (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource
): Promise<number | undefined> => {
  const { video } = ctx
  const { signal } = ctx.controller
  const known = (): number | undefined => {
    if (ctx.playing !== playing || signal.aborted) return undefined
    const seconds = ctx.durations?.[playing.id] ?? video.duration
    return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined
  }
  if (known() !== undefined || ctx.playing !== playing || signal.aborted)
    return known()
  await new Promise<void>((resolve) => {
    const done = () => {
      video.removeEventListener('durationchange', done)
      signal.removeEventListener('abort', done)
      resolve()
    }
    video.addEventListener('durationchange', done)
    signal.addEventListener('abort', done)
  })
  return known()
}
