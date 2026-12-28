/**
 * The subtitle tracks of the playing source itself, which can disagree.
 *
 * @module domains/player/engines/episode/own-tracks/util
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { alignCues, type Alignment } from '@player/engines/episode/cue-align'
import { readStarts } from '@player/engines/episode/cue-files'
import { sharesFile } from '@player/engines/episode/languages'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'
import { arbitrate, type OwnVerdict } from './arbitrate'

/** The languages compared first: the fullest and most watched ones. */
const PREFERRED = ['es', 'en']

/** Settled answers, and the call in flight, per source and pair. */
const held = new WeakMap<EpisodeContext, Map<string, Promise<OwnVerdict>>>()

const rankOf = ({ language }: EpisodeSubtitleTrack): number => {
  const rank = PREFERRED.indexOf(language)
  return rank < 0 ? PREFERRED.length : rank
}

const ownTracks = (ctx: EpisodeContext, { provider }: EpisodePlaybackSource) =>
  (ctx.data?.subtitles ?? [])
    .filter((track) => track.provider === provider)
    .sort((a, b) => rankOf(a) - rankOf(b))

/** Compares `shown` (else the preferred track) with one other own track. */
const judge = async (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource,
  shown?: EpisodeSubtitleTrack
): Promise<OwnVerdict> => {
  const tracks = ownTracks(ctx, source)
  const first = shown ?? tracks[0]
  const second = tracks.find(({ language }) => language !== first?.language)
  if (!first || !second) return {}
  const verdicts = held.get(ctx) ?? new Map<string, Promise<OwnVerdict>>()
  held.set(ctx, verdicts)
  const key = `${source.id}|${[first.id, second.id].sort().join('|')}`
  const running =
    verdicts.get(key) ??
    arbitrate(ctx, source, [first, second]).then((verdict) => {
      if (verdict.isUnsettled) verdicts.delete(key)
      return verdict
    })
  verdicts.set(key, running)
  return running
}

/**
 * Tracks timed for the playing file, fit to compare others with: a proven one
 * first, then the own ones, then those of the same file; never a wrong one.
 */
export const trustedTracks = async (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource
): Promise<EpisodeSubtitleTrack[]> => {
  const { wrong, right } = await judge(ctx, source)
  const shared = (ctx.data?.subtitles ?? []).filter(
    (track) =>
      track.provider !== source.provider &&
      sharesFile(track.provider, source.provider)
  )
  const all = [...ownTracks(ctx, source), ...shared]
  const first = right ? [right] : []
  return [
    ...first,
    ...all.filter((track) => track.id !== wrong?.id && track.id !== right?.id),
  ]
}

/**
 * How to move the shown own track when it is the one timed for another file.
 */
export const ownCorrection = async (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource,
  shown: EpisodeSubtitleTrack
): Promise<Alignment | undefined> => {
  const { wrong, right } = await judge(ctx, source, shown)
  if (!right || wrong?.id !== shown.id) return undefined
  const [reference, candidate] = await Promise.all([
    readStarts(ctx, right),
    readStarts(ctx, shown),
  ])
  if (!reference || !candidate) return undefined
  const alignment = alignCues(reference, candidate)
  return alignment.kind === 'different' ? undefined : alignment
}
