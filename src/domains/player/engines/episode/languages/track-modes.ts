/**
 * Keeps exactly one subtitle text track active.
 *
 * @module domains/player/engines/episode/languages/track-modes
 * @remarks
 * The chosen track runs `hidden` (loaded, cues fire, nothing drawn): the DOM
 * overlay renders it. Browsers may switch a second track to `showing` after
 * load (a `default` attribute, a language match), so the chosen label is
 * enforced over every subtitle/caption track. Chapters and metadata tracks are never touched.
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
  for (const track of Array.from(tracks)) {
    if (!track || !isSubtitleKind(track.kind)) continue
    const mode = label !== null && track.label === label ? 'hidden' : 'disabled'
    if (track.mode !== mode) track.mode = mode
  }
}

/**
 * Lets the browser draw the active subtitle track itself (native
 * Picture-in-Picture shows no page overlay) or hands drawing back to ours.
 *
 * @param tracks - The media element's text tracks
 * @param from - Mode of the track to switch
 * @param to - Mode to switch it to
 */
export const swapSubtitleMode = (
  tracks: ArrayLike<SubtitleTrackLike>,
  from: 'showing' | 'hidden',
  to: 'showing' | 'hidden'
): void => {
  for (const track of Array.from(tracks))
    if (track && isSubtitleKind(track.kind) && track.mode === from)
      track.mode = to
}
