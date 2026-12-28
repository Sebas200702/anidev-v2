/**
 * Segments for a source with no reference track (hardsub or dub): those of a
 * file of the same audio that lasts the same, unmoved.
 *
 * @module domains/player/engines/episode/moved-segments/same-length
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { EpisodeContext } from '@player/engines/episode/context'
import { sourceSeconds } from '@player/engines/episode/own-tracks'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { SAME_LENGTH_SECONDS } from './align-donor'
import { moveSegment } from './move-segment'

/**
 * Reads one donor's length at a time and stops once every kind is found.
 *
 * @param donors - Sources of the same kind (sub or dub) with a missing kind
 * @param missing - Kinds still wanted; the found ones are taken out
 * @param duration - Length of the playing file
 */
export const sameLengthSegments = async (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource,
  donors: readonly EpisodePlaybackSource[],
  missing: Set<SkipSegment['kind']>,
  duration: number
): Promise<SkipSegment[]> => {
  const found: SkipSegment[] = []
  for (const donor of donors) {
    const wanted = donor.skipTimes?.filter(({ kind }) => missing.has(kind))
    if (!wanted?.length || donor.audioLanguage !== playing.audioLanguage)
      continue
    const seconds = await sourceSeconds(ctx, donor)
    if (
      seconds === undefined ||
      Math.abs(seconds - duration) > SAME_LENGTH_SECONDS
    )
      continue
    for (const segment of wanted) {
      const kept = moveSegment(
        { kind: 'constant', shift: 0 },
        segment,
        duration
      )
      if (kept && missing.delete(kept.kind)) found.push(kept)
    }
    if (missing.size === 0) break
  }
  return found
}
