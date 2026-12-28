/**
 * Builds the subtitle tracks and keeps the shown one in sync with the file on
 * screen.
 *
 * @module domains/player/engines/episode/subtitle-sync/util
 * @remarks
 * A track borrowed from a provider with another file is compared by cue times
 * with a track of the playing file, then moved, or left out when it belongs
 * to another episode. Only the shown language is read, and never before the
 * tracks are on the element, so video start does not wait.
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import {
  pickSubtitleTracks,
  sharesFile,
} from '@player/engines/episode/languages'
import { subtitlesOf } from '@player/engines/episode/selection'
import {
  episodeSessionStore,
  patchSession,
} from '@player/engines/episode/session'
import {
  alignmentOf,
  usableTracks,
} from '@player/engines/episode/subtitle-verdicts'
import type { EpisodeSubtitle } from '@player/engines/episode/types'
import { syncSubtitleTracks } from '@player/engines/episode/video'
import { compareTracks } from './files'
import { moveCues } from './move'

/** Rebuilds the list without the track just ruled out. */
const dropRuledOut = (ctx: EpisodeContext): void => {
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

const alignShown = async (
  ctx: EpisodeContext,
  language: string,
  element: HTMLTrackElement
): Promise<void> => {
  const source = ctx.playing
  const { signal } = ctx.controller
  if (!source || ctx.option?.kind !== 'sub') return
  const track = pickSubtitleTracks(usableTracks(ctx), source.provider).find(
    (held) => held.language === language
  )
  if (!track || sharesFile(track.provider, source.provider)) return
  // Own tracks first: `pickSubtitleTracks` ranks the same way.
  const references = (ctx.data?.subtitles ?? [])
    .filter((held) => sharesFile(held.provider, source.provider))
    .sort(
      (a, b) =>
        Number(b.provider === source.provider) -
        Number(a.provider === source.provider)
    )
  if (references.length === 0) return
  const alignment = await alignmentOf(ctx, source.id, track, () =>
    compareTracks(track, references, ctx.fetchImpl ?? fetch, signal)
  )
  // A late answer never touches a newer source or episode.
  if (!alignment || signal.aborted || ctx.controller.signal !== signal) return
  if (ctx.playing !== source) return
  if (alignment.kind === 'different') return dropRuledOut(ctx)
  moveCues(element, alignment, () => ctx.watchCues?.())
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
  if (element)
    void alignShown(ctx, tracks[index].srcLang, element).catch(() => undefined)
}
