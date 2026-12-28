/**
 * Which of two disagreeing tracks of one source is timed for another file.
 *
 * @module domains/player/engines/episode/own-tracks/arbitrate
 * @remarks
 * The wrong one is the track that coincides with another provider's track of a
 * file of another length. No such track, or one for each, decides nothing.
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { alignCues, type Alignment } from '@player/engines/episode/cue-align'
import { readStarts } from '@player/engines/episode/cue-files'
import { sharesFile } from '@player/engines/episode/languages'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'
import { playingSeconds, sourceSeconds } from './lengths'

/** Own tracks this close everywhere are the same timing. */
const AGREE_SECONDS = 1
/** A file this much longer or shorter is another cut. */
const OTHER_CUT_SECONDS = 5

export interface OwnVerdict {
  wrong?: EpisodeSubtitleTrack
  right?: EpisodeSubtitleTrack
  /** Something could not be read yet: ask again instead of keeping this. */
  isUnsettled?: boolean
}

const agrees = (alignment: Alignment): boolean => {
  if (alignment.kind === 'different') return false
  const stretches =
    alignment.kind === 'constant' ? [alignment] : alignment.stretches
  return stretches.every(({ shift }) => Math.abs(shift) <= AGREE_SECONDS)
}

interface OtherCuts {
  providers: string[]
  /** Every length needed was read. */
  isComplete: boolean
}

/** Providers whose file is not the length of the one on screen. */
const otherCuts = async (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource
): Promise<OtherCuts> => {
  const duration = await playingSeconds(ctx, playing)
  if (duration === undefined) return { providers: [], isComplete: false }
  const sources = new Map(
    (ctx.data?.sources.sub ?? [])
      .filter(
        ({ provider, format }) =>
          format === 'hls' && !sharesFile(provider, playing.provider)
      )
      .map((source) => [source.provider, source])
  )
  const lengths = await Promise.all(
    [...sources.values()].map(async (source) => ({
      provider: source.provider,
      seconds: await sourceSeconds(ctx, source),
    }))
  )
  return {
    providers: lengths
      .filter(
        ({ seconds }) =>
          seconds !== undefined &&
          Math.abs(seconds - duration) > OTHER_CUT_SECONDS
      )
      .map(({ provider }) => provider),
    isComplete: lengths.every(({ seconds }) => seconds !== undefined),
  }
}

/**
 * Whether a track of one of those providers has this very timing; `undefined`
 * when something that could have shown it was not read.
 */
const hasOtherTiming = async (
  ctx: EpisodeContext,
  track: EpisodeSubtitleTrack,
  lines: readonly number[],
  { providers, isComplete }: OtherCuts
): Promise<boolean | undefined> => {
  let isAllRead = isComplete
  for (const provider of providers) {
    const tracks = (ctx.data?.subtitles ?? []).filter((held) =>
      sharesFile(held.provider, provider)
    )
    const witness =
      tracks.find(({ language }) => language === track.language) ??
      tracks.find(({ language }) => language === 'en') ??
      tracks[0]
    if (!witness) continue
    const starts = await readStarts(ctx, witness)
    if (!starts) {
      isAllRead = false
      continue
    }
    const found = alignCues(starts, lines)
    if (found.kind === 'constant' && Math.abs(found.shift) < AGREE_SECONDS)
      return true
  }
  return isAllRead ? false : undefined
}

/** `{}` when they agree, or nothing singles one of them out. */
export const arbitrate = async (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource,
  [first, second]: readonly [EpisodeSubtitleTrack, EpisodeSubtitleTrack]
): Promise<OwnVerdict> => {
  const [a, b] = await Promise.all([
    readStarts(ctx, first),
    readStarts(ctx, second),
  ])
  if (!a || !b) return { isUnsettled: true }
  if (agrees(alignCues(b, a))) return {}
  const cuts = await otherCuts(ctx, playing)
  const isFirstOff = await hasOtherTiming(ctx, first, a, cuts)
  const isSecondOff = await hasOtherTiming(ctx, second, b, cuts)
  if (isFirstOff === undefined || isSecondOff === undefined)
    return { isUnsettled: true }
  if (isFirstOff === isSecondOff) return {}
  return isFirstOff
    ? { wrong: first, right: second }
    : { wrong: second, right: first }
}
