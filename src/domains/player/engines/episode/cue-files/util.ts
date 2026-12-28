/**
 * Cue start times of the subtitle files, read once per engine.
 *
 * @module domains/player/engines/episode/cue-files/util
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import type { EpisodeSubtitleTrack } from '@player/engines/episode/types'

/** A file with fewer spoken lines (signs, songs, garbage) decides nothing. */
const MIN_LINES = 50
/** A cue on screen longer than this is a sign, not speech. */
const MAX_LINE_SECONDS = 12

const TIMING =
  /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n?/

const toSeconds = (stamp: string): number =>
  stamp
    .replace(',', '.')
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0)

/** Whether the text is speech: no sound notes, songs or adverts. */
const isSpoken = (text: string): boolean => {
  const plain = text.replace(/<[^>]+>|\{[^}]*\}/g, '')
  const core = plain.replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim()
  return (
    core.length > 1 &&
    !plain.includes('♪') &&
    !/opensubtitles|\.org|www\.|kaa\.lt/i.test(plain)
  )
}

/** Start times of the spoken lines of a WebVTT file. */
const spokenStarts = (file: string): number[] => {
  const starts: number[] = []
  for (const block of file.replace(/\r/g, '').split(/\n\s*\n/)) {
    const timing = TIMING.exec(block)
    if (!timing) continue
    const [line, from, to] = timing
    const start = toSeconds(from)
    if (toSeconds(to) - start > MAX_LINE_SECONDS) continue
    if (isSpoken(block.slice(timing.index + line.length))) starts.push(start)
  }
  return starts
}

/**
 * What stays with a track's file. Ids are positions in a list that changes,
 * and the signature before `/vtt/` expires; the sealed address after it is the
 * same on every poll.
 */
export const fileOf = ({ url }: Pick<EpisodeSubtitleTrack, 'url'>): string =>
  url.slice(url.lastIndexOf('/vtt/') + 1)

type Lines = Promise<number[] | undefined>

const held = new WeakMap<EpisodeContext, Map<string, Lines>>()

const fetchStarts = async (ctx: EpisodeContext, url: string): Lines => {
  try {
    const response = await (ctx.fetchImpl ?? fetch)(url, {
      signal: ctx.controller.signal,
    })
    if (!response.ok) return undefined
    const starts = spokenStarts(await response.text())
    return starts.length >= MIN_LINES ? starts : undefined
  } catch {
    return undefined
  }
}

/**
 * The spoken lines of a track, `undefined` when the file cannot tell (failed,
 * unreadable or nearly empty); only an answer is remembered.
 */
export const readStarts = (
  ctx: EpisodeContext,
  track: EpisodeSubtitleTrack
): Lines => {
  const file = fileOf(track)
  const files = held.get(ctx) ?? new Map<string, Lines>()
  held.set(ctx, files)
  const running =
    files.get(file) ??
    fetchStarts(ctx, track.url).then((starts) => {
      if (!starts) files.delete(file)
      return starts
    })
  files.set(file, running)
  return running
}
