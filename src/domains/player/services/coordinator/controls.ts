/**
 * Playback controls shared by every surface (mini, dock, media keys).
 *
 * @module domains/player/services/coordinator/controls
 * @remarks
 * Surfaces never hold the coordinator: they call these functions, which
 * forward to whichever coordinator the shell started. Before the shell is
 * hydrated they do nothing.
 */

/** Imperative playback actions. Queue changes go through `dispatch`. */
export interface PlaybackControls {
  play(): void
  pause(): void
  toggle(): void
  /** Seeks the active item to `seconds`. */
  seek(seconds: number): void
  /** Sets the output volume, 0-1. */
  setVolume(volume: number): void
  /** Sets the playback speed of the active item. */
  setRate(rate: number): void
  /** Shows the subtitle track of a language, or hides them for `null`. */
  setCaptions(languageCode: string | null): void
  /** Loads the current item again after a failure ("Reintentar"). */
  retry(): void
}

let active: PlaybackControls | undefined

/** Installs (or clears) the controls the shell's coordinator exposes. */
export const setActiveControls = (controls: PlaybackControls | undefined) => {
  active = controls
}

/** Stable facade over the active coordinator. */
export const playbackControls: PlaybackControls = {
  play: () => active?.play(),
  pause: () => active?.pause(),
  toggle: () => active?.toggle(),
  seek: (seconds) => active?.seek(seconds),
  setVolume: (volume) => active?.setVolume(volume),
  setRate: (rate) => active?.setRate(rate),
  setCaptions: (languageCode) => active?.setCaptions(languageCode),
  retry: () => active?.retry(),
}
