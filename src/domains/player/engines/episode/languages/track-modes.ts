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

/** The part of a `TextTrackList` the guard listens to. */
export type SubtitleTrackListLike = ArrayLike<SubtitleTrackLike> &
  Pick<EventTarget, 'addEventListener' | 'removeEventListener'>

/**
 * Keeps `enforceSingleSubtitleTrack` true after the fact.
 *
 * @remarks
 * Browsers run their own automatic text-track selection once tracks load
 * (device language, the OS captions setting) and may turn a second track
 * `showing`, so a viewer saw our overlay plus the browser's own subtitle. Any
 * change of the list re-applies the rule: every other track is disabled and
 * the chosen one stays `hidden` (our overlay draws it), unless the browser
 * has to draw it itself (`isNative`, native Picture-in-Picture).
 *
 * @param tracks - The media element's text tracks
 * @param getLabel - Label of the track to show now, `null` for none
 * @param isNative - The browser is drawing the chosen track on purpose
 * @returns Stops the guard
 */
export const guardSingleSubtitleTrack = (
  tracks: SubtitleTrackListLike,
  getLabel: () => string | null,
  isNative: () => boolean
): (() => void) => {
  const apply = () => {
    const label = getLabel()
    for (const track of Array.from(tracks)) {
      if (!track || !isSubtitleKind(track.kind)) continue
      const isChosen = label !== null && track.label === label
      let mode: SubtitleTrackLike['mode'] = 'disabled'
      if (isChosen) {
        mode = track.mode === 'showing' && isNative() ? 'showing' : 'hidden'
      }
      if (track.mode !== mode) track.mode = mode
    }
  }
  tracks.addEventListener('change', apply)
  tracks.addEventListener('addtrack', apply)
  return () => {
    tracks.removeEventListener('change', apply)
    tracks.removeEventListener('addtrack', apply)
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
