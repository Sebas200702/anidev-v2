/**
 * Own tracks singled out as timed for another file. That stays true of the two
 * files, even once the track that proved it is no longer listed.
 *
 * @module domains/player/engines/episode/own-tracks/proven
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { fileOf } from '@player/engines/episode/cue-files'
import type { EpisodeSubtitleTrack } from '@player/engines/episode/types'
import type { OwnVerdict } from './arbitrate'

const held = new WeakMap<EpisodeContext, Map<string, OwnVerdict[]>>()

export const keepProven = (
  ctx: EpisodeContext,
  sourceId: string,
  verdict: OwnVerdict
): void => {
  const sources = held.get(ctx) ?? new Map<string, OwnVerdict[]>()
  held.set(ctx, sources)
  sources.set(sourceId, [...(sources.get(sourceId) ?? []), verdict])
}

/** The verdict about `shown`, or with none shown the first of the source. */
export const provenOf = (
  ctx: EpisodeContext,
  sourceId: string,
  shown?: EpisodeSubtitleTrack
): OwnVerdict | undefined =>
  held
    .get(ctx)
    ?.get(sourceId)
    ?.find(
      ({ wrong, right }) =>
        !shown ||
        [wrong, right].some((track) => track && fileOf(track) === fileOf(shown))
    )
