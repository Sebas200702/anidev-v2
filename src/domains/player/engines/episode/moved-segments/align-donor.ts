/**
 * How the cut of a source with skip times relates to the one on screen.
 *
 * @module domains/player/engines/episode/moved-segments/align-donor
 * @remarks
 * A source without any subtitle track of its own file is stood in for by a
 * track of a file that lasts the same.
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { alignCues, type Alignment } from '@player/engines/episode/cue-align'
import { fileOf, readStarts } from '@player/engines/episode/cue-files'
import { sharesFile } from '@player/engines/episode/languages'
import { sourceSeconds } from '@player/engines/episode/own-tracks'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'

/** Files this close in length are the same cut. */
export const SAME_LENGTH_SECONDS = 1
/** Donor tracks tried before giving up. */
const CANDIDATES = 3

const tracksOf = (ctx: EpisodeContext, provider: string) =>
  (ctx.data?.subtitles ?? [])
    .filter((track) => sharesFile(track.provider, provider))
    .sort((a, b) => Number(b.language === 'en') - Number(a.language === 'en'))

/** Tracks of the first other file, not the playing one, as long as `donor`. */
const sameLengthTracks = async (
  ctx: EpisodeContext,
  donor: EpisodePlaybackSource,
  playing: EpisodePlaybackSource
): Promise<EpisodeSubtitleTrack[]> => {
  const wanted = await sourceSeconds(ctx, donor)
  if (wanted === undefined) return []
  for (const source of ctx.data?.sources.sub ?? []) {
    if (sharesFile(source.provider, playing.provider)) continue
    const tracks = tracksOf(ctx, source.provider)
    if (tracks.length === 0) continue
    const seconds = await sourceSeconds(ctx, source)
    if (
      seconds !== undefined &&
      Math.abs(seconds - wanted) <= SAME_LENGTH_SECONDS
    )
      return tracks
  }
  return []
}

/**
 * @param references - Trusted tracks of the playing file
 * @returns The alignment and the files it came from; `undefined` when there
 * are no files to compare
 */
export const alignDonor = async (
  ctx: EpisodeContext,
  donor: EpisodePlaybackSource,
  playing: EpisodePlaybackSource,
  references: readonly EpisodeSubtitleTrack[]
): Promise<{ alignment: Alignment; files: string[] } | undefined> => {
  let candidates = tracksOf(ctx, donor.provider)
  if (candidates.length === 0)
    candidates = await sameLengthTracks(ctx, donor, playing)
  for (const candidate of candidates.slice(0, CANDIDATES)) {
    const lines = await readStarts(ctx, candidate)
    if (!lines) continue
    for (const reference of references) {
      const starts = await readStarts(ctx, reference)
      if (starts)
        return {
          alignment: alignCues(starts, lines),
          files: [fileOf(reference), fileOf(candidate)],
        }
    }
  }
  return undefined
}
