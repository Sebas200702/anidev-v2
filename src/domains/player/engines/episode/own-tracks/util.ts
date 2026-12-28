/**
 * The subtitle tracks of the playing source itself, which can disagree.
 *
 * @module domains/player/engines/episode/own-tracks/util
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { alignCues, type Alignment } from '@player/engines/episode/cue-align'
import { fileOf, readStarts } from '@player/engines/episode/cue-files'
import { evidenceOf, hasNewEvidence } from '@player/engines/episode/evidence'
import { sharesFile } from '@player/engines/episode/languages'
import { forgetAgainst } from '@player/engines/episode/subtitle-verdicts'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'
import { arbitrate, type OwnVerdict } from './arbitrate'
import { keepProven, provenOf } from './proven'

/** The languages compared first: the fullest and most watched ones. */
const PREFERRED = ['es', 'en']

interface Asked {
  /** What was listed when the question was asked. */
  evidence: Set<string>
  answer: Promise<OwnVerdict>
}

/** Settled answers, and the call in flight, per source and pair of files. */
const held = new WeakMap<EpisodeContext, Map<string, Asked>>()

const rankOf = ({ language }: EpisodeSubtitleTrack): number => {
  const rank = PREFERRED.indexOf(language)
  return rank < 0 ? PREFERRED.length : rank
}

const ownTracks = (ctx: EpisodeContext, { provider }: EpisodePlaybackSource) =>
  (ctx.data?.subtitles ?? [])
    .filter((track) => track.provider === provider)
    .sort((a, b) => rankOf(a) - rankOf(b))

/**
 * Compares `shown` (else the preferred track) with one other own track. A
 * track singled out stays so; "nothing to tell them apart" is asked again when
 * more is listed.
 */
const judge = async (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource,
  shown?: EpisodeSubtitleTrack
): Promise<OwnVerdict> => {
  const proven = provenOf(ctx, source.id, shown)
  if (proven) return proven
  const tracks = ownTracks(ctx, source)
  const first = shown ?? tracks[0]
  const second = tracks.find(({ language }) => language !== first?.language)
  if (!first || !second) return {}
  const verdicts = held.get(ctx) ?? new Map<string, Asked>()
  held.set(ctx, verdicts)
  const key = `${source.id}|${[fileOf(first), fileOf(second)].sort().join('|')}`
  const last = verdicts.get(key)
  if (last && !hasNewEvidence(ctx, last.evidence)) return last.answer
  const asked: Asked = {
    evidence: evidenceOf(ctx.data),
    answer: arbitrate(ctx, source, [first, second]).then((verdict) => {
      if (verdict.isUnsettled && verdicts.get(key) === asked)
        verdicts.delete(key)
      if (verdict.wrong) {
        keepProven(ctx, source.id, verdict)
        forgetAgainst(ctx, fileOf(verdict.wrong))
      }
      return verdict
    }),
  }
  verdicts.set(key, asked)
  return asked.answer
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
  const judged = [wrong, right].flatMap((track) =>
    track ? [fileOf(track)] : []
  )
  return [...first, ...all.filter((track) => !judged.includes(fileOf(track)))]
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
  if (!right || !wrong || fileOf(wrong) !== fileOf(shown)) return undefined
  const [reference, candidate] = await Promise.all([
    readStarts(ctx, right),
    readStarts(ctx, shown),
  ])
  if (!reference || !candidate) return undefined
  const alignment = alignCues(reference, candidate)
  return alignment.kind === 'different' ? undefined : alignment
}
