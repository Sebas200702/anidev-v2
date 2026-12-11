/**
 * Keeps exactly one subtitle text track visible.
 *
 * @module anime/components/videojs-episode-player/subtitle-track-modes
 * @remarks
 * Browsers may switch a second track to `showing` after load (a `default`
 * attribute, a language match), so the chosen label is enforced over every
 * subtitle/caption track. Chapters and metadata tracks are never touched.
 */

/** The part of a `TextTrack` this module reads and writes. */
export interface SubtitleTrackLike {
  kind: string
  label: string
  mode: 'showing' | 'disabled' | 'hidden'
}

const isSubtitleKind = (kind: string): boolean =>
  kind === 'subtitles' || kind === 'captions'

/**
 * @param tracks - The media element's text tracks
 * @param label - Label of the only track to show, or `null` to show none
 */
export const enforceSingleSubtitleTrack = (
  tracks: ArrayLike<SubtitleTrackLike>,
  label: string | null
): void => {
  for (let index = 0; index < tracks.length; index += 1) {
    const track = tracks[index]
    if (!track || !isSubtitleKind(track.kind)) continue
    const mode =
      label !== null && track.label === label ? 'showing' : 'disabled'
    if (track.mode !== mode) track.mode = mode
  }
}
