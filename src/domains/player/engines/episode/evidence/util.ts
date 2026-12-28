/**
 * What a decision can be taken from: the files and sources listed now.
 *
 * @module domains/player/engines/episode/evidence/util
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { fileOf } from '@player/engines/episode/cue-files'
import type { PlaybackData } from '@player/engines/episode/types'

export const evidenceOf = (data: PlaybackData | undefined): Set<string> =>
  new Set([
    ...(data?.subtitles ?? []).map(fileOf),
    ...[...(data?.sources.sub ?? []), ...(data?.sources.dub ?? [])].map(
      ({ id }) => id
    ),
  ])

/** Whether something is listed now that was not in `held`. */
export const hasNewEvidence = (
  ctx: EpisodeContext,
  held: ReadonlySet<string>
): boolean => [...evidenceOf(ctx.data)].some((item) => !held.has(item))
