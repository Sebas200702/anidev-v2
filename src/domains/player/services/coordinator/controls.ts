/**
 * Playback controls shared by every surface (mini, dock, media keys).
 *
 * @module domains/player/services/coordinator/controls
 * @remarks
 * Surfaces never hold the coordinator: they call these functions, which
 * forward to whichever coordinator the shell started. Before the shell is
 * hydrated they do nothing. While a room drives the player, play, pause, seek
 * and speed go to the room, which moves everyone; {@link localControls} still
 * reaches this device alone.
 */
import { roomSessionStore } from '@player/services/room-session/store'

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
  /**
   * Plays at `rate` without calling it the chosen speed: how a room closes a
   * gap of a few tenths. Engines that cannot do it ignore it.
   */
  nudge?(rate: number): void
  /** Shows the subtitle track of a language, or hides them for `null`. */
  setCaptions(languageCode: string | null): void
  /** Loads the current item again after a failure ("Retry"). */
  retry(): void
}

let active: PlaybackControls | undefined

/** Installs (or clears) the controls the shell's coordinator exposes. */
export const setActiveControls = (controls: PlaybackControls | undefined) => {
  active = controls
}

/** Whoever answers the shared actions: the room, or this device. */
const shared = () => roomSessionStore.getState().room?.controls ?? active

/** This device's player, whether or not a room is on. */
export const localControls: PlaybackControls = {
  play: () => active?.play(),
  pause: () => active?.pause(),
  toggle: () => active?.toggle(),
  seek: (seconds) => active?.seek(seconds),
  setVolume: (volume) => active?.setVolume(volume),
  setRate: (rate) => active?.setRate(rate),
  nudge: (rate) => active?.nudge?.(rate),
  setCaptions: (languageCode) => active?.setCaptions(languageCode),
  retry: () => active?.retry(),
}

/** Stable facade every surface calls. */
export const playbackControls: PlaybackControls = {
  ...localControls,
  play: () => shared()?.play(),
  pause: () => shared()?.pause(),
  toggle: () => shared()?.toggle(),
  seek: (seconds) => shared()?.seek(seconds),
  setRate: (rate) => shared()?.setRate(rate),
}
