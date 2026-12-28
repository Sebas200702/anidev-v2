/**
 * Builds the subtitle tracks and keeps the shown one in sync with the file on
 * screen.
 *
 * @module domains/player/engines/episode/subtitle-sync/util
 * @remarks
 * A track borrowed from a provider with another file is compared by cue times
 * with a track of the playing file, then moved, or left out when it belongs
 * to another episode. An own track is moved when another own one proves it was
 * timed for another file. Only the shown language is read, and never before the
 * tracks are on the element, so video start does not wait.
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { sharesFile } from '@player/engines/episode/languages'
import { fileOf } from '@player/engines/episode/cue-files'
import {
  ownCorrection,
  trustedTracks,
} from '@player/engines/episode/own-tracks'
import { subtitlesOf } from '@player/engines/episode/selection'
import {
  episodeSessionStore,
  patchSession,
} from '@player/engines/episode/session'
import {
  alignmentOf,
  knownAlignment,
} from '@player/engines/episode/subtitle-verdicts'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitle,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'
import { syncSubtitleTracks } from '@player/engines/episode/video'
import { checkEpisode, compareTracks } from './files'
import { isMovedOtherwise, moveCues } from './move'

interface Shown {
  element: HTMLTrackElement
  /** The track the element was built from, however the list changes. */
  track: EpisodeSubtitleTrack
}

const onElement = new WeakMap<EpisodeContext, Shown>()

/** Rebuilds the list and its elements, keeping the language shown. */
const republish = (ctx: EpisodeContext): void => {
  const wanted = episodeSessionStore.getState().subtitleLanguage
  const tracks = subtitlesOf(ctx).map((track) => ({
    ...track,
    default: track.srcLang === wanted,
  }))
  const shown = tracks.find((track) => track.default)
  patchSession({
    subtitles: tracks,
    subtitleLanguage: shown?.srcLang ?? null,
  })
  showSubtitles(ctx, tracks, shown?.label ?? null)
  ctx.watchCues?.()
}

/** The alignment of a track borrowed from another file. */
const borrowedAlignment = async (
  ctx: EpisodeContext,
  source: EpisodePlaybackSource,
  track: EpisodeSubtitleTrack
) => {
  const references = await trustedTracks(ctx, source)
  const [reference] = references
  if (reference)
    return alignmentOf(ctx, source.id, track, fileOf(reference), () =>
      compareTracks(ctx, track, references)
    )
  const known = knownAlignment(ctx, source.id, track)
  if (known || track.provider !== 'opensubtitles') return known
  return alignmentOf(ctx, source.id, track, undefined, () =>
    checkEpisode(ctx, track)
  )
}

const alignShown = async (
  ctx: EpisodeContext,
  { element, track }: Shown
): Promise<void> => {
  const source = ctx.playing
  const { signal } = ctx.controller
  if (!source || ctx.option?.kind !== 'sub') return
  const isOwn = track.provider === source.provider
  if (!isOwn && sharesFile(track.provider, source.provider)) return
  const alignment = isOwn
    ? await ownCorrection(ctx, source, track)
    : await borrowedAlignment(ctx, source, track)
  // A late answer never touches a newer source or episode.
  if (!alignment || signal.aborted || ctx.controller.signal !== signal) return
  if (ctx.playing !== source) return
  if (alignment.kind === 'different') return republish(ctx)
  // Cues moved once are never moved again: a new answer needs a new element.
  if (isMovedOtherwise(element, alignment)) return republish(ctx)
  moveCues(element, alignment, () => ctx.watchCues?.())
}

/** Asks again about the track on screen, on the element it already has. */
export const realignShown = (ctx: EpisodeContext): void => {
  const shown = onElement.get(ctx)
  if (shown) void alignShown(ctx, shown).catch(() => undefined)
}

/**
 * Replaces the `<track>` children and syncs the shown one in the background.
 *
 * @param label - Label of the track to show, `null` for none
 */
export const showSubtitles = (
  ctx: EpisodeContext,
  tracks: readonly EpisodeSubtitle[],
  label: string | null
): void => {
  const elements = syncSubtitleTracks(ctx.video, tracks, label, ctx.createTrack)
  const index = tracks.findIndex((track) => track.label === label)
  const element = elements?.[index]
  const track = ctx.data?.subtitles.find(
    ({ url }) => url === tracks[index]?.src
  )
  if (!element || !track) return void onElement.delete(ctx)
  onElement.set(ctx, { element, track })
  realignShown(ctx)
}
