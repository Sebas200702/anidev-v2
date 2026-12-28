/**
 * Cue start times of the subtitle files to compare.
 *
 * @module domains/player/engines/episode/subtitle-sync/files
 */
import { alignCues, type Alignment } from '@player/engines/episode/cue-align'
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
export const spokenStarts = (file: string): number[] => {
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
 * Lines the candidate up with the first reference that has enough speech.
 *
 * @returns `undefined` when the files cannot tell (failed or unreadable)
 */
export const compareTracks = async (
  candidate: EpisodeSubtitleTrack,
  references: readonly EpisodeSubtitleTrack[],
  fetchImpl: typeof fetch,
  signal: AbortSignal
): Promise<Alignment | undefined> => {
  const read = async ({ url }: EpisodeSubtitleTrack) => {
    try {
      const response = await fetchImpl(url, { signal })
      return response.ok ? spokenStarts(await response.text()) : []
    } catch {
      return []
    }
  }
  const lines = await read(candidate)
  if (lines.length < MIN_LINES) return undefined
  for (const reference of references) {
    const starts = await read(reference)
    if (starts.length >= MIN_LINES) return alignCues(starts, lines)
  }
  return undefined
}
