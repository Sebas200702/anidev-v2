/**
 * Playback speed on a music element.
 *
 * @module domains/player/engines/audio/rate
 */

/**
 * Sets the speed and the default speed together: loading a source resets
 * `playbackRate` to `defaultPlaybackRate`, which would drop the viewer's speed.
 */
export const setElementRate = (element: HTMLMediaElement, rate: number) => {
  element.defaultPlaybackRate = rate
  element.playbackRate = rate
}
