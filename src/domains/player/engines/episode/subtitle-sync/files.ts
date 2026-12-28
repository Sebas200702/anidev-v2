/**
 * The two comparisons a borrowed track can go through.
 *
 * @module domains/player/engines/episode/subtitle-sync/files
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import {
  alignCues,
  isSameEpisode,
  type Alignment,
} from '@player/engines/episode/cue-align'
import { readStarts } from '@player/engines/episode/cue-files'
import type { EpisodeSubtitleTrack } from '@player/engines/episode/types'

/** Other providers' tracks tried to identify an episode. */
const WITNESSES = 3

/**
 * Lines the candidate up with the first reference that has enough speech.
 *
 * @returns `undefined` when the files cannot tell
 */
export const compareTracks = async (
  ctx: EpisodeContext,
  candidate: EpisodeSubtitleTrack,
  references: readonly EpisodeSubtitleTrack[]
): Promise<Alignment | undefined> => {
  const lines = await readStarts(ctx, candidate)
  if (!lines) return undefined
  for (const reference of references) {
    const starts = await readStarts(ctx, reference)
    if (starts) return alignCues(starts, lines)
  }
  return undefined
}

/**
 * With nothing of the playing file, only the episode can be checked: a track
 * no other provider agrees with is another one. The shift to the file on
 * screen stays unknown, so a right one is left as it is (shift 0).
 */
export const checkEpisode = async (
  ctx: EpisodeContext,
  candidate: EpisodeSubtitleTrack
): Promise<Alignment | undefined> => {
  const lines = await readStarts(ctx, candidate)
  if (!lines) return undefined
  const byProvider = new Map(
    (ctx.data?.subtitles ?? [])
      .filter(({ provider }) => provider !== candidate.provider)
      .sort((a, b) => Number(b.language === 'en') - Number(a.language === 'en'))
      .map((track) => [track.provider, track])
  )
  let isCompared = false
  for (const witness of [...byProvider.values()].slice(0, WITNESSES)) {
    const starts = await readStarts(ctx, witness)
    if (!starts) continue
    if (isSameEpisode(starts, lines)) return { kind: 'constant', shift: 0 }
    isCompared = true
  }
  return isCompared ? { kind: 'different' } : undefined
}
