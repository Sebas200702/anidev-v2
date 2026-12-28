/**
 * How each borrowed subtitle track lines up with each source, kept for as
 * long as the engine lives.
 *
 * @module domains/player/engines/episode/subtitle-verdicts/util
 */
import type { Alignment } from '@player/engines/episode/cue-align'
import type { EpisodeContext } from '@player/engines/episode/context'
import { fileOf } from '@player/engines/episode/cue-files'
import { distrust } from '@player/engines/episode/found-segments'
import type { EpisodeSubtitleTrack } from '@player/engines/episode/types'

/** `undefined` when the files could not tell. */
type Answer = Promise<Alignment | undefined>

interface Verdict {
  alignment: Alignment
  /** File compared with; `undefined` when only the episode was checked. */
  against?: string
}

interface Verdicts {
  known: Map<string, Verdict>
  pending: Map<string, Answer>
}

const held = new WeakMap<EpisodeContext, Verdicts>()

const verdictsOf = (ctx: EpisodeContext): Verdicts => {
  const verdicts = held.get(ctx) ?? { known: new Map(), pending: new Map() }
  held.set(ctx, verdicts)
  return verdicts
}

const keyOf = (sourceId: string | undefined, track: EpisodeSubtitleTrack) =>
  `${sourceId}|${fileOf(track)}`

/** The server tracks not known to be another episode on the playing source. */
export const usableTracks = (
  ctx: EpisodeContext
): readonly EpisodeSubtitleTrack[] => {
  const tracks = ctx.data?.subtitles ?? []
  const known = held.get(ctx)?.known
  if (!known?.size) return tracks
  const sourceId = ctx.playing?.id
  return tracks.filter(
    (track) => known.get(keyOf(sourceId, track))?.alignment.kind !== 'different'
  )
}

/** The answer already given for these files on this source. */
export const knownAlignment = (
  ctx: EpisodeContext,
  sourceId: string,
  track: EpisodeSubtitleTrack
): Alignment | undefined =>
  held.get(ctx)?.known.get(keyOf(sourceId, track))?.alignment

/** Drops the answers given against a file since proved to be wrong. */
export const forgetAgainst = (ctx: EpisodeContext, file: string): void => {
  distrust(ctx, file)
  const known = held.get(ctx)?.known
  for (const [key, verdict] of known ?? [])
    if (verdict.against === file) known?.delete(key)
}

/**
 * Compares once per source and file. An answer the files could not give, and
 * one reached with no reference once there is one, is asked again.
 */
export const alignmentOf = (
  ctx: EpisodeContext,
  sourceId: string,
  track: EpisodeSubtitleTrack,
  against: string | undefined,
  compare: () => Answer
): Answer => {
  const { known, pending } = verdictsOf(ctx)
  const key = keyOf(sourceId, track)
  const verdict = known.get(key)
  if (verdict && (verdict.against !== undefined || against === undefined))
    return Promise.resolve(verdict.alignment)
  const asked = `${key}|${against}`
  const running =
    pending.get(asked) ??
    compare().then((alignment) => {
      pending.delete(asked)
      if (alignment) known.set(key, { alignment, against })
      return alignment
    })
  pending.set(asked, running)
  return running
}
