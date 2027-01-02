/**
 * Timings of the TV screen.
 *
 * @module domains/player/cast/tv-screen/constants
 */
export const INFO_MS = 5000
/** Time a song is presented: it loads too fast to be read otherwise. */
export const INTRO_MS = 4000
/** Quiet time before a paused picture is covered by the episode details. */
export const PAUSED_DETAILS_MS = 6000
export const SEEK_STEP = 10
/** A mark the viewer never confirms goes away. */
export const AIM_MS = 8000
/** A finished song leaves the screen if no other one comes by then. */
export const SONG_OVER_MS = 5000
export const TOAST_MS = 3000
/** What the TV says itself is news, not the answer to a press. */
export const SAY_MS = 8000
export const TOAST_TITLES = {
  ui: 'TV screen updated',
  'subtitle-style': 'Subtitle style updated',
} as const
/** The next episode is offered this long before the end, in seconds. */
export const NEXT_WINDOW = 20
/** Subtitle positions (0 to 100) that clear the info bar and the preview. */
export const SUBTITLES_OVER_INFO = 69
export const SUBTITLES_OVER_PREVIEW = 100
/** Room of two subtitle lines at size 100, in percent of the height. */
export const SUBTITLE_ROOM_PERCENT = 13
/** Keys a TV remote may send for Back. */
export const BACK_KEYS: readonly string[] = [
  'Escape',
  'Backspace',
  'GoBack',
  'BrowserBack',
]

/** Remote keys that play or pause. */
export const TOGGLE_KEYS = ['Enter', 'MediaPlayPause']
