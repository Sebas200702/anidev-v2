/**
 * Constants of the trailer bar.
 *
 * @module domains/player/components/TrailerDockBar/constants
 */

/** Speeds offered until the embed reports the ones it supports. */
export const FALLBACK_RATES: readonly number[] = [0.5, 1, 1.5, 2]

/** Shown until the first play opens the embed. */
export const PRIVACY_NOTE =
  'Private: no connection to YouTube until you press play'

/** Icon of a ticket: 16px, `brand-300` while its menu is open. */
export const TICKET_ICON_CLASS =
  'size-4 text-neutral-300 group-aria-expanded:text-editorial-ink'
