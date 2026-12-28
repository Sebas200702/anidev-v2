/**
 * Moves the opening and ending of another cut onto the file on screen, by the
 * subtitle cue times.
 *
 * @module domains/player/engines/episode/moved-segments/util
 * @remarks
 * Alignment serves subtitled sources only: subtitle tracks are timed for the
 * subtitled file. A source with no reference track goes by file length.
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { EpisodeContext } from '@player/engines/episode/context'
import { foundSegments } from '@player/engines/episode/found-segments'
import { sharesFile } from '@player/engines/episode/languages'
import { trustedTracks } from '@player/engines/episode/own-tracks'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { alignDonor } from './align-donor'
import { moveSegment } from './move-segment'
import { sameLengthSegments } from './same-length'

/** Sources of the same audio kind, another file, with a missing kind. */
const donorsOf = (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource,
  missing: ReadonlySet<SkipSegment['kind']>
) => {
  const { sub = [], dub = [] } = ctx.data?.sources ?? {}
  const isPlaying = ({ id }: EpisodePlaybackSource) => id === playing.id
  const isSubbed = sub.some(isPlaying)
  const isDubbed = !isSubbed && dub.some(isPlaying)
  const kind = isDubbed ? dub : sub
  const donors = (isSubbed || isDubbed ? kind : []).filter(
    ({ provider, skipTimes }) =>
      !sharesFile(provider, playing.provider) &&
      skipTimes?.some((segment) => missing.has(segment.kind))
  )
  return { donors, isSubbed }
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
  const missing = new Set(kinds)
  const { keep } = foundSegments(ctx, playing.id)
  const { donors, isSubbed } = donorsOf(ctx, playing, missing)
  if (donors.length === 0) return []
  // Subtitle tracks are timed for the subtitled file: a dub has none.
  const references = isSubbed ? await trustedTracks(ctx, playing) : []
  if (references.length === 0)
    return sameLengthSegments(ctx, playing, donors, missing, duration).then(
      keep
    )
  const found: SkipSegment[] = []
  for (const donor of donors) {
    const wanted = donor.skipTimes?.filter(({ kind }) => missing.has(kind))
    if (!wanted?.length) continue
    const aligned = await alignDonor(ctx, donor, playing, references)
    if (!aligned) continue
    for (const segment of wanted) {
      const moved = moveSegment(aligned.alignment, segment, duration)
      if (!moved || !missing.delete(moved.kind)) continue
      keep([moved], aligned.files)
      found.push(moved)
    }
  }
  return found
}
