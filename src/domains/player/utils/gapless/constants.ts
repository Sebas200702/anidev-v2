/**
 * Constants of the gapless hand-over.
 *
 * @module domains/player/utils/gapless/constants
 */

/** The next track is loaded on a second engine this long before the end. */
export const GAPLESS_PREPARE_SECONDS = 10

/** The second engine starts this much before the end to cover its start-up. */
export const GAPLESS_LEAD_MS = 80

/** Fade-in of the second engine, short enough to be a pure click guard. */
export const GAPLESS_FADE_MS = 30
