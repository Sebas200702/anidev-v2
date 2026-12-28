/**
 * Moves the opening and ending of another cut onto the file on screen, by the
 * subtitle cue times.
 *
 * @module domains/player/engines/episode/moved-segments/util
 * @remarks
 * Subtitled sources only: subtitle tracks are timed for the subtitled file.
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { EpisodeContext } from '@player/engines/episode/context'
import { shiftAt, type Alignment } from '@player/engines/episode/cue-align'
import { sharesFile } from '@player/engines/episode/languages'
import { trustedTracks } from '@player/engines/episode/own-tracks'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { alignDonor } from './align-donor'

/** A moved segment whose length changed more than this spans two cuts. */
const MAX_LENGTH_CHANGE = 3
/** A moved segment may stick out of the video by this much. */
const EDGE_TOLERANCE = 2

/** Each end moved by the shift of its own time; `undefined` if unsound. */
const moveSegment = (
  alignment: Alignment,
  { kind, startSeconds, endSeconds }: SkipSegment,
  duration: number
): SkipSegment | undefined => {
  const startShift = shiftAt(alignment, startSeconds)
  const endShift = shiftAt(alignment, endSeconds)
  if (startShift === null || endShift === null) return undefined
  const start = startSeconds + startShift
  const end = endSeconds + endShift
  const isUnsound =
    Math.abs(endShift - startShift) > MAX_LENGTH_CHANGE ||
    start < -EDGE_TOLERANCE ||
    end > duration + EDGE_TOLERANCE
  if (isUnsound) return undefined
  return {
    kind,
    startSeconds: Math.max(0, start),
    endSeconds: Math.min(end, duration),
  }
}

/**
 * @param kinds - Kinds nothing of the playing file is known for
 * @returns The ones another source of the same audio could give
 */
export const movedSegments = async (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource,
  kinds: readonly SkipSegment['kind'][],
  duration: number
): Promise<SkipSegment[]> => {
  const subbed = ctx.data?.sources.sub ?? []
  if (!subbed.some(({ id }) => id === playing.id)) return []
  const missing = new Set(kinds)
  const donors = subbed.filter(
    ({ provider, skipTimes }) =>
      !sharesFile(provider, playing.provider) &&
      skipTimes?.some(({ kind }) => missing.has(kind))
  )
  if (donors.length === 0) return []
  const references = await trustedTracks(ctx, playing)
  if (references.length === 0) return []
  const found: SkipSegment[] = []
  for (const donor of donors) {
    const wanted = donor.skipTimes?.filter(({ kind }) => missing.has(kind))
    if (!wanted?.length) continue
    const alignment = await alignDonor(ctx, donor, playing, references)
    if (!alignment) continue
    for (const segment of wanted) {
      const moved = moveSegment(alignment, segment, duration)
      if (!moved || !missing.delete(moved.kind)) continue
      found.push(moved)
    }
  }
  return found
}
