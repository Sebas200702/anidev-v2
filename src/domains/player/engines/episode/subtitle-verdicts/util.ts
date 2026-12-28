/**
 * How each borrowed subtitle track lines up with each source, kept for as
 * long as the engine lives.
 *
 * @module domains/player/engines/episode/subtitle-verdicts/util
 */
import type { Alignment } from '@player/engines/episode/cue-align'
import type { EpisodeContext } from '@player/engines/episode/context'
import type { EpisodeSubtitleTrack } from '@player/engines/episode/types'

/** `undefined` when the files could not tell. */
type Answer = Promise<Alignment | undefined>

interface Verdicts {
  known: Map<string, Alignment>
  pending: Map<string, Answer>
}

const held = new WeakMap<EpisodeContext, Verdicts>()

const verdictsOf = (ctx: EpisodeContext): Verdicts => {
  const verdicts = held.get(ctx) ?? { known: new Map(), pending: new Map() }
  held.set(ctx, verdicts)
  return verdicts
}

const keyOf = (sourceId: string | undefined, track: EpisodeSubtitleTrack) =>
  `${sourceId}|${track.id}`

/** The server tracks not known to be another episode on the playing source. */
export const usableTracks = (
  ctx: EpisodeContext
): readonly EpisodeSubtitleTrack[] => {
  const tracks = ctx.data?.subtitles ?? []
  const known = held.get(ctx)?.known
  if (!known?.size) return tracks
  return tracks.filter(
    (track) => known.get(keyOf(ctx.playing?.id, track))?.kind !== 'different'
  )
}

/**
 * Compares once per source and track; an answer the files could not give is
 * asked again next time.
 */
export const alignmentOf = (
  ctx: EpisodeContext,
  sourceId: string,
  track: EpisodeSubtitleTrack,
  compare: () => Answer
): Answer => {
  const { known, pending } = verdictsOf(ctx)
  const key = keyOf(sourceId, track)
  const answer = known.get(key)
  if (answer) return Promise.resolve(answer)
  const running =
    pending.get(key) ??
    compare().then((alignment) => {
      pending.delete(key)
      if (alignment) known.set(key, alignment)
      return alignment
    })
  pending.set(key, running)
  return running
}
