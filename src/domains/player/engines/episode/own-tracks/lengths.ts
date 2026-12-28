/**
 * How long the file of a source is, from its playlists or the element.
 *
 * @module domains/player/engines/episode/own-tracks/lengths
 */
import { parsePlaylist } from '@streaming/playlist/quality'
import type { EpisodeContext } from '@player/engines/episode/context'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'

const SEGMENT_LENGTH = /^#EXTINF:\s*([\d.]+)/gm

const read = new WeakMap<
  EpisodeContext,
  Map<string, Promise<number | undefined>>
>()

const readSeconds = async (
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
 * Seconds of an HLS source: the master, then one variant. `undefined` for
 * another format or a failed read; only a length is remembered.
 */
export const sourceSeconds = (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource
): Promise<number | undefined> => {
  const lengths = read.get(ctx) ?? new Map()
  read.set(ctx, lengths)
  const running =
    lengths.get(source.id) ??
    readSeconds(ctx, source).then((seconds) => {
      if (seconds === undefined) lengths.delete(source.id)
      return seconds
    })
  lengths.set(source.id, running)
  return running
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
