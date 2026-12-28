/**
 * Uses what a later poll brings for the source already on screen.
 *
 * @module domains/player/engines/episode/playback-update/util
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { evidenceOf, hasNewEvidence } from '@player/engines/episode/evidence'
import { refreshChapters } from '@player/engines/episode/load-chapters'
import { realignShown } from '@player/engines/episode/subtitle-sync'
import type { PlaybackData } from '@player/engines/episode/types'

/**
 * Asks again about the shown subtitles and the missing opening or ending. A
 * list that only reorders, shrinks or is signed again changes nothing.
 *
 * @param previous - Playback held before this answer
 */
export const followPlayback = (
  ctx: EpisodeContext,
  previous: PlaybackData | undefined
): void => {
  if (!ctx.playing || !hasNewEvidence(ctx, evidenceOf(previous))) return
  realignShown(ctx)
  refreshChapters(ctx)
}
