/**
 * Constants of the sleep timer.
 *
 * @module domains/player/utils/sleep-timer/constants
 */

/** Minutes the "Apagar en" menu offers. */
export const SLEEP_MINUTE_CHOICES = [15, 30, 45, 60] as const

/** The countdown shows its warning (with "Cancelar") this long before the end. */
export const SLEEP_WARNING_MS = 30_000

/** The volume fades to silence over this many last milliseconds. */
export const SLEEP_FADE_MS = 20_000
