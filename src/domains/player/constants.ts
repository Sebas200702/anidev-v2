/**
 * Player-wide constants.
 *
 * @module domains/player/constants
 */
import type { PlayerPrefs } from './types'

/** Maximum number of played uids kept for "previous". */
export const HISTORY_CAP = 100

/** "Previous" restarts the item when played past this many seconds. */
export const PREVIOUS_RESTART_SECONDS = 3

/** Preload the next item when this many seconds remain beyond the crossfade. */
export const PRELOAD_LEAD_SECONDS = 10

/** Floor for the preload window, regardless of crossfade length. */
export const PRELOAD_MIN_WINDOW_SECONDS = 20

/** The skip opening/ending button hides itself after this delay. */
export const SKIP_BUTTON_HIDE_MS = 5000

/** Longest crossfade the user can choose. */
export const MAX_CROSSFADE_SECONDS = 12

/** `localStorage` key for the player preferences. */
export const PREFS_STORAGE_KEY = 'anidev:player:prefs'

/** `localStorage` key for the queue snapshot. */
export const QUEUE_STORAGE_KEY = 'anidev:player:queue'

/** Schema version of the queue snapshot. */
export const QUEUE_SNAPSHOT_VERSION = 1

/** Actor id used by commands issued on this device. */
export const LOCAL_ACTOR_ID = 'local'

/** Defaults used when nothing (or something invalid) is stored. */
export const DEFAULT_PREFS: PlayerPrefs = {
  volume: 1,
  isMuted: false,
  crossfadeSeconds: 0,
  video: { quality: { mode: 'auto', height: 1080 }, resume: 'auto' },
  floatOnScroll: false,
  mini: { x: 100, y: 100, width: 320, snap: 'corners' },
}

/** Safe margin between the mini-player and the viewport edges, in px. */
export const MINI_MARGIN_PX = 16

/** Distance an Alt+arrow press moves the mini-player, in px. */
export const MINI_KEY_STEP_PX = 16

/** Default (small) mini-player card width, in px. */
export const MINI_WIDTH_PX = 320

/** Narrowest mini-player card the corner handle allows, in px. */
export const MINI_MIN_WIDTH_PX = 240

/** Widest mini-player card the corner handle allows, in px. */
export const MINI_MAX_WIDTH_PX = 560

/** Width the double click switches to from the small size, in px. */
export const MINI_LARGE_WIDTH_PX = 480

/** Vertical travel that turns a touch drag on the mobile bar into a swipe. */
export const SWIPE_THRESHOLD_PX = 64

/** Pointer travel under which a press on the mini media counts as a click. */
export const MINI_DRAG_THRESHOLD_PX = 4
