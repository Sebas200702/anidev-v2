/**
 * Timings of the TV screen.
 *
 * @module domains/player/cast/tv-screen/constants
 */
export const INFO_MS = 5000
/** Quiet time before a paused picture is covered by the episode details. */
export const PAUSED_DETAILS_MS = 6000
export const SEEK_STEP = 10
export const SEEK_MS = 1500
export const TOAST_MS = 3000
export const TOAST_TITLES = {
  ui: 'TV screen updated',
  'subtitle-style': 'Subtitle style updated',
} as const
/** The next episode is offered this long before the end, in seconds. */
export const NEXT_WINDOW = 20
export const NEXT_COUNTDOWN_MS = 8000
/** Subtitle position (0 to 100) that clears the info bar and the ticket. */
export const SUBTITLES_OVER_INFO = 69
export const SUBTITLES_OVER_SKIP = 65
/** Keys a TV remote may send for Back. */
export const BACK_KEYS: readonly string[] = [
  'Escape',
  'Backspace',
  'GoBack',
  'BrowserBack',
]
