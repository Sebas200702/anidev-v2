/**
 * Player-wide constants.
 *
 * @module domains/player/constants
 */
import {
  DEFAULT_AUDIO,
  DEFAULT_CONTROLS,
  DEFAULT_LANGUAGE_PREFS,
  DEFAULT_QUEUE_PREFS,
  DEFAULT_SAVING,
} from './default-extras'
import { DEFAULT_FILTER_SETTINGS } from './filters/constants'
import type { PlayerPrefs, SubtitleStyle } from './types'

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

/** Crossfade lengths the FUNDIDO ticket offers (seconds, 0 = off). */
export const CROSSFADE_CHOICES = [0, 2, 4, 6, 8, 12] as const

/** `localStorage` key for the player preferences. */
export const PREFS_STORAGE_KEY = 'anidev:player:prefs'

/** `localStorage` key for the queue snapshot. */
export const QUEUE_STORAGE_KEY = 'anidev:player:queue'

/** Schema version of the queue snapshot. */
export const QUEUE_SNAPSHOT_VERSION = 1

/** Actor id used by commands issued on this device. */
export const LOCAL_ACTOR_ID = 'local'

/** Subtitle style used until the viewer changes it (FIG. 19). */
export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  font: 'body',
  size: 100,
  color: 'white',
  backgroundOpacity: 0.6,
  outline: 'thin',
  edge: 'outline',
  edgeColor: 'black',
  position: 20,
}

/** Defaults used when nothing (or something invalid) is stored. */
export const DEFAULT_PREFS: PlayerPrefs = {
  volume: 1,
  isMuted: false,
  crossfadeSeconds: 0,
  video: {
    quality: { mode: 'auto', height: 1080 },
    resume: 'auto',
    skipSegments: 'button',
    skipEndings: 'button',
    skipRecaps: 'button',
    mobileQuality: { mode: 'fixed', height: 720 },
  },
  subtitles: DEFAULT_SUBTITLE_STYLE,
  floatOnScroll: false,
  mini: {
    x: 100,
    y: 100,
    width: 400,
    place: 'bottom-right',
    isEnabled: true,
    kinds: ['episode', 'music', 'manga'],
    onLeave: 'stop',
  },
  queue: DEFAULT_QUEUE_PREFS,
  language: DEFAULT_LANGUAGE_PREFS,
  controls: DEFAULT_CONTROLS,
  saving: DEFAULT_SAVING,
  audio: DEFAULT_AUDIO,
  enhance: DEFAULT_FILTER_SETTINGS,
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

/** Saved progress below this many seconds is ignored on resume. */
export const RESUME_MIN_SECONDS = 10

/** Progress this close to the end counts as finished: start over. */
export const RESUME_END_MARGIN_SECONDS = 20

/** How long the "From the start" ticket stays after an automatic resume. */
export const RESUME_TICKET_MS = 5000

/** How long the "ask" card waits before it keeps the saved position. */
export const RESUME_ASK_MS = 6000

/** `localStorage` key of the anonymous watch progress. */
export const LOCAL_PROGRESS_KEY = 'anidev:player:progress'

/** Most episodes kept in the local progress map (oldest dropped first). */
export const LOCAL_PROGRESS_CAP = 200

/** Playback speeds the speed ticket offers (E7). */
export const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const

/** Seconds a J/L seek moves. */
export const SEEK_LONG_SECONDS = 10

/** Seconds an arrow-key seek moves. */
export const SEEK_SHORT_SECONDS = 5

/** Volume step of the up/down arrow keys. */
export const VOLUME_STEP = 0.05

/** Wait before each poll while the server still resolves sources. */
export const PLAYBACK_POLL_DELAYS_MS = [
  1000, 2000, 3000, 4000, 5000, 5000,
] as const

/**
 * Seconds into the episode up to which a late-arriving preferred language
 * replaces the playing one by itself; later it is only offered.
 */
export const LATE_LANGUAGE_AUTO_SECONDS = 15

/** `localStorage` key prefix of the per-anime language preference (E4). */
export const LANGUAGE_PREF_KEY_PREFIX = 'anidev:player:episode-language:'
