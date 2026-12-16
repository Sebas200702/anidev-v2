/**
 * Constants of the Document Picture-in-Picture window.
 *
 * @module domains/player/engines/episode/pip/constants
 */

/** Default window width, in px. */
export const PIP_DEFAULT_WIDTH = 480

/** Narrowest window for a tall video, in px. */
export const PIP_MIN_WIDTH = 320

/** Tallest window, in px. */
export const PIP_MAX_HEIGHT = 360

/** Seconds the skip buttons of the window move. */
export const PIP_SKIP_SECONDS = 10

/** Fired on the video once it lives in the Document PiP window. */
export const PIP_ENTER_EVENT = 'anidev:documentpip-enter'

/** Fired on the video once it is back on the page. */
export const PIP_LEAVE_EVENT = 'anidev:documentpip-leave'
